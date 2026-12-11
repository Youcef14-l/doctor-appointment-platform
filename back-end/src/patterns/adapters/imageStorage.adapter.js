import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../../config/env.js";
import { AppError } from "../../shared/errors/AppError.js";

/**
 * DESIGN PATTERN: Adapter Pattern + Dependency Inversion Principle (DIP)
 *
 * Problem:
 *   Doctor profile image management must persist binaries in Supabase Storage
 *   in production while supporting local disk storage or in-memory test doubles
 *   without coupling `doctorsService` to any specific storage SDK or HTTP API.
 *
 * Participants:
 *   - ImageStorageAdapter (Target contract): defines `upload` and `remove`.
 *   - SupabaseImageStorageAdapter (Adapter): translates calls to Supabase Storage REST API.
 *   - LocalImageStorageAdapter (Adapter): stores files safely on local disk under `/api/uploads`.
 *   - createImageStorageAdapter (Factory): selects the active adapter from environment config.
 */
export class ImageStorageAdapter {
  /**
   * @param {{ objectPath: string, buffer: Buffer, contentType: string }} _params
   * @returns {Promise<{ url: string, path: string }>}
   */
  async upload(_params) {
    throw new Error("ImageStorageAdapter.upload must be implemented");
  }

  /**
   * @param {string} _objectPath
   * @returns {Promise<void>}
   */
  async remove(_objectPath) {
    throw new Error("ImageStorageAdapter.remove must be implemented");
  }
}

function normalizeObjectPath(objectPath) {
  const cleaned = String(objectPath || "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "");
  if (!cleaned || cleaned.includes("..")) {
    throw new AppError("Invalid storage object path.", 400, "INVALID_STORAGE_PATH");
  }
  return cleaned;
}

export class SupabaseImageStorageAdapter extends ImageStorageAdapter {
  constructor({ supabaseUrl, serviceRoleKey, bucket = "doctor-profiles" }) {
    super();
    this.supabaseUrl = supabaseUrl.replace(/\/$/, "");
    this.serviceRoleKey = serviceRoleKey;
    this.bucket = bucket;
  }

  async upload({ objectPath, buffer, contentType }) {
    const safePath = normalizeObjectPath(objectPath);
    const endpoint = `${this.supabaseUrl}/storage/v1/object/${encodeURIComponent(this.bucket)}/${safePath}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.serviceRoleKey}`,
        apikey: this.serviceRoleKey,
        "Content-Type": contentType,
        "x-upsert": "true",
      },
      body: buffer,
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new AppError(
        `Failed to upload image to storage (${response.status}).`,
        502,
        "STORAGE_UPLOAD_FAILED",
        detail ? [detail] : undefined,
      );
    }

    return {
      url: `${this.supabaseUrl}/storage/v1/object/public/${encodeURIComponent(this.bucket)}/${safePath}`,
      path: safePath,
    };
  }

  async remove(objectPath) {
    if (!objectPath) return;
    const safePath = normalizeObjectPath(objectPath);
    const endpoint = `${this.supabaseUrl}/storage/v1/object/${encodeURIComponent(this.bucket)}/${safePath}`;

    const response = await fetch(endpoint, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${this.serviceRoleKey}`,
        apikey: this.serviceRoleKey,
      },
    });

    if (!response.ok && response.status !== 404) {
      throw new AppError(
        `Failed to delete image from storage (${response.status}).`,
        502,
        "STORAGE_DELETE_FAILED",
      );
    }
  }
}

export class LocalImageStorageAdapter extends ImageStorageAdapter {
  constructor({ baseDir = path.resolve(process.cwd(), env.UPLOAD_DIR) } = {}) {
    super();
    this.baseDir = path.resolve(baseDir);
  }

  _resolveSafePath(objectPath) {
    const safePath = normalizeObjectPath(objectPath);
    const target = path.resolve(this.baseDir, safePath);
    if (!target.startsWith(`${this.baseDir}${path.sep}`)) {
      throw new AppError("Invalid storage object path.", 400, "INVALID_STORAGE_PATH");
    }
    return { safePath, target };
  }

  async upload({ objectPath, buffer }) {
    const { safePath, target } = this._resolveSafePath(objectPath);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, buffer);
    return {
      url: `/api/uploads/${safePath}`,
      path: safePath,
    };
  }

  async remove(objectPath) {
    if (!objectPath) return;
    const { target } = this._resolveSafePath(objectPath);
    try {
      await fs.unlink(target);
    } catch (err) {
      if (err?.code !== "ENOENT") {
        throw err;
      }
    }
  }
}

export function createImageStorageAdapter(config = env) {
  if (config.SUPABASE_URL && config.SUPABASE_SERVICE_ROLE_KEY) {
    return new SupabaseImageStorageAdapter({
      supabaseUrl: config.SUPABASE_URL,
      serviceRoleKey: config.SUPABASE_SERVICE_ROLE_KEY,
      bucket: config.SUPABASE_STORAGE_BUCKET || "doctor-profiles",
    });
  }
  return new LocalImageStorageAdapter({
    baseDir: path.resolve(process.cwd(), config.UPLOAD_DIR || "uploads"),
  });
}
