import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  buildDoctorProfileImagePath,
  MAX_PROFILE_IMAGE_BYTES,
  validateProfileImageFile,
} from "../../src/shared/utils/imageUpload.js";
import { LocalImageStorageAdapter } from "../../src/patterns/adapters/imageStorage.adapter.js";
import { createDoctorsService } from "../../src/modules/doctors/doctors.service.js";

const VALID_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const VALID_JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);
const VALID_WEBP = Buffer.concat([
  Buffer.from("RIFF", "ascii"),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from("WEBP", "ascii"),
]);

describe("Doctor Profile Image Validation & Storage", () => {
  it("accepts valid JPEG, PNG, and WebP buffers", () => {
    assert.equal(
      validateProfileImageFile({ buffer: VALID_PNG, mimetype: "image/png", size: VALID_PNG.length }).ext,
      "png",
    );
    assert.equal(
      validateProfileImageFile({ buffer: VALID_JPEG, mimetype: "image/jpeg", size: VALID_JPEG.length }).ext,
      "jpg",
    );
    assert.equal(
      validateProfileImageFile({ buffer: VALID_WEBP, mimetype: "image/webp", size: VALID_WEBP.length }).ext,
      "webp",
    );
  });

  it("rejects files exceeding 5 MB, unsupported MIME types, and spoofed magic bytes", () => {
    assert.throws(
      () => validateProfileImageFile(null),
      /Image file is required/,
    );
    assert.throws(
      () =>
        validateProfileImageFile({
          buffer: VALID_PNG,
          mimetype: "image/png",
          size: MAX_PROFILE_IMAGE_BYTES + 1,
        }),
      /must not exceed 5 MB/,
    );
    assert.throws(
      () =>
        validateProfileImageFile({
          buffer: VALID_PNG,
          mimetype: "image/svg+xml",
          size: VALID_PNG.length,
        }),
      /Unsupported image format/,
    );
    assert.throws(
      () =>
        validateProfileImageFile({
          buffer: Buffer.from("<html><script>alert(1)</script></html>"),
          mimetype: "image/jpeg",
          size: 40,
        }),
      /does not match the declared image format/,
    );
  });

  it("builds safe UUID-scoped storage paths and blocks invalid IDs", () => {
    const docId = "11111111-1111-4111-8111-111111111111";
    const key = buildDoctorProfileImagePath(docId, "webp");
    assert.match(key, new RegExp(`^doctors/${docId}/profile/[0-9a-f-]+\\.webp$`));

    assert.throws(
      () => buildDoctorProfileImagePath("../etc/passwd", "png"),
      /Invalid doctor identifier/,
    );
  });

  it("stores and removes files safely in LocalImageStorageAdapter and blocks traversal", async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "masante-img-"));
    const adapter = new LocalImageStorageAdapter({ baseDir: tmpDir });

    try {
      const uploaded = await adapter.upload({
        objectPath: "doctors/test/profile/avatar.png",
        buffer: VALID_PNG,
        contentType: "image/png",
      });
      assert.equal(uploaded.url, "/api/uploads/doctors/test/profile/avatar.png");
      const saved = await fs.readFile(path.join(tmpDir, uploaded.path));
      assert.deepEqual(saved, VALID_PNG);

      await assert.rejects(
        () =>
          adapter.upload({
            objectPath: "../../escape.png",
            buffer: VALID_PNG,
            contentType: "image/png",
          }),
        /Invalid storage object path/,
      );

      await adapter.remove(uploaded.path);
      await adapter.remove(uploaded.path); // idempotent on missing file
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it("uploads, replaces old image, and rolls back on DB failure in doctorsService", async () => {
    const docId = "22222222-2222-4222-8222-222222222222";
    const removedPaths = [];
    const uploadedPaths = [];

    const mockStorage = {
      async upload({ objectPath }) {
        uploadedPaths.push(objectPath);
        return { url: `https://cdn.example/${objectPath}`, path: objectPath };
      },
      async remove(objectPath) {
        removedPaths.push(objectPath);
      },
    };

    const mockRepo = {
      async findDoctorImageByUserId() {
        return {
          userId: docId,
          profileImageUrl: "https://cdn.example/doctors/old.png",
          profileImagePath: "doctors/old.png",
        };
      },
      async updateDoctorProfileImage(_id, data) {
        return data;
      },
    };

    const service = createDoctorsService(mockRepo, mockStorage);
    const result = await service.uploadProfileImage(docId, {
      buffer: VALID_PNG,
      mimetype: "image/png",
      size: VALID_PNG.length,
    });

    assert.match(result.profileImageUrl, /^https:\/\/cdn\.example\/doctors\//);
    assert.deepEqual(removedPaths, ["doctors/old.png"]);

    // Rollback test when DB update throws
    const failingRepo = {
      async findDoctorImageByUserId() {
        return { userId: docId, profileImageUrl: null, profileImagePath: null };
      },
      async updateDoctorProfileImage() {
        throw new Error("DB failure");
      },
    };
    const failingService = createDoctorsService(failingRepo, mockStorage);
    await assert.rejects(
      () =>
        failingService.uploadProfileImage(docId, {
          buffer: VALID_PNG,
          mimetype: "image/png",
          size: VALID_PNG.length,
        }),
      /DB failure/,
    );
    assert.equal(removedPaths.length, 2);
    assert.equal(removedPaths[1], uploadedPaths[1]);
  });
});
