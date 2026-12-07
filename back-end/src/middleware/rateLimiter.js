import { env } from "../config/env.js";
import { sendError } from "../shared/utils/response.js";

/**
 * Creates a lightweight sliding-window rate limiter middleware.
 * Disabled in test environment to avoid interfering with test suites.
 *
 * @param {Object} [options]
 * @param {number} [options.windowMs=900000] - Window duration in milliseconds
 * @param {number} [options.max=100] - Maximum requests per window per IP
 * @param {string} [options.message]
 */
export function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  max = 100,
  message = "Too many requests, please try again later.",
} = {}) {
  const hits = new Map();

  return function rateLimiter(req, res, next) {
    if (env.NODE_ENV === "test") return next();

    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const record = hits.get(key);

    if (!record || now > record.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      if (hits.size > 5000) {
        for (const [k, v] of hits.entries()) {
          if (now > v.resetAt) hits.delete(k);
        }
      }
      return next();
    }

    record.count += 1;
    if (record.count > max) {
      return sendError(res, {
        statusCode: 429,
        message,
      });
    }

    return next();
  };
}
