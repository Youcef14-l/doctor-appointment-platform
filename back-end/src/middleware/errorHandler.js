import { env } from "../config/env.js";
import { AppError, mapDatabaseError } from "../shared/errors/AppError.js";
import { sendError } from "../shared/utils/response.js";

/**
 * Centralized Express error handler.
 * Maps operational, Zod, JWT, and Prisma/PostgreSQL errors into safe JSON payloads.
 */
export function errorHandler(err, _req, res, _next) {
  let resolved = err;

  if (!(resolved instanceof AppError)) {
    const mappedDb = mapDatabaseError(resolved);
    if (mappedDb) {
      resolved = mappedDb;
    } else if (resolved?.type === "entity.parse.failed") {
      resolved = new AppError("Malformed JSON request body", 400, [], "INVALID_JSON");
    }
  }

  if (resolved instanceof AppError) {
    return sendError(res, {
      statusCode: resolved.statusCode,
      message: resolved.message,
      errors: resolved.errors,
    });
  }

  // Unexpected errors: log safely without leaking stack traces to clients
  if (env.NODE_ENV !== "test") {
    console.error("[UnhandledError]", err?.message || err);
  }

  return sendError(res, {
    statusCode: 500,
    message: "An unexpected internal error occurred",
    errors: [],
  });
}
