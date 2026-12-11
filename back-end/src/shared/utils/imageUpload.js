import crypto from "node:crypto";
import { BadRequestError } from "../errors/AppError.js";

export const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIME_TYPES = Object.freeze({
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
});

function matchesMagicBytes(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

/**
 * Validates an uploaded profile image file on size, MIME type, and actual magic bytes.
 * @param {{ buffer?: Buffer, mimetype?: string, size?: number }} file
 * @returns {{ ext: string, contentType: string, buffer: Buffer }}
 */
export function validateProfileImageFile(file) {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new BadRequestError("Image file is required.");
  }

  const size = file.size ?? file.buffer.length;
  if (size > MAX_PROFILE_IMAGE_BYTES) {
    throw new BadRequestError("Image size must not exceed 5 MB.");
  }

  const ext = ALLOWED_IMAGE_MIME_TYPES[file.mimetype];
  if (!ext) {
    throw new BadRequestError("Unsupported image format. Allowed formats: JPEG, PNG, WebP.");
  }

  if (!matchesMagicBytes(file.buffer, file.mimetype)) {
    throw new BadRequestError("File content does not match the declared image format.");
  }

  return {
    ext,
    contentType: file.mimetype,
    buffer: file.buffer,
  };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Generates a deterministic, path-traversal-safe storage key scoped to the doctor ID.
 */
export function buildDoctorProfileImagePath(doctorId, ext) {
  if (!UUID_REGEX.test(String(doctorId || ""))) {
    throw new BadRequestError("Invalid doctor identifier for storage path.");
  }
  const safeExt = String(ext || "").replace(/[^a-z0-9]/gi, "").toLowerCase();
  if (!safeExt) {
    throw new BadRequestError("Invalid image extension.");
  }
  return `doctors/${doctorId}/profile/${crypto.randomUUID()}.${safeExt}`;
}
