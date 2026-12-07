import { ForbiddenError, UnauthorizedError } from "../shared/errors/AppError.js";
import { ACCOUNT_STATUSES } from "../shared/constants/enums.js";

/**
 * Role-based access control middleware.
 * Rejects unauthenticated requests (401) or mismatched roles (403).
 *
 * @param {...string} allowedRoles
 */
export function authorize(...allowedRoles) {
  return function roleGuard(req, _res, next) {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ForbiddenError("You do not have permission to access this resource"),
      );
    }
    return next();
  };
}

/**
 * Ensures the authenticated user's account status is ACTIVE.
 * Used on operational routes such as booking or confirming appointments.
 */
export function requireActiveAccount(req, _res, next) {
  if (!req.user) {
    return next(new UnauthorizedError());
  }
  if (req.user.status !== ACCOUNT_STATUSES.ACTIVE) {
    return next(
      new ForbiddenError(
        "Your account must be active and verified to perform this action",
        "ACCOUNT_NOT_ACTIVE",
      ),
    );
  }
  return next();
}
