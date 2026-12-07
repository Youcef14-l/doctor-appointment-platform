import { ValidationError } from "../shared/errors/AppError.js";

/**
 * Validates request body, query, and/or route params against Zod schemas.
 * Stores sanitized output on `req.validated` and replaces `req.body` when a body schema
 * is provided, protecting against mass assignment.
 *
 * @param {{ body?: import("zod").ZodTypeAny, query?: import("zod").ZodTypeAny, params?: import("zod").ZodTypeAny }} schemas
 */
export function validate(schemas) {
  return function zodValidate(req, _res, next) {
    const errors = [];
    req.validated = req.validated || {};

    for (const part of ["params", "query", "body"]) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part] ?? {});
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            location: part,
            field: issue.path.join(".") || part,
            message: issue.message,
          });
        }
      } else {
        req.validated[part] = result.data;
        if (part === "body") {
          req.body = result.data;
        }
      }
    }

    if (errors.length > 0) {
      return next(new ValidationError("Validation failed", errors));
    }

    return next();
  };
}
