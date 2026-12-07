import { NotFoundError } from "../shared/errors/AppError.js";

/**
 * Catches unmatched API routes and forwards a standardized 404 error.
 */
export function notFoundHandler(req, _res, next) {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
}
