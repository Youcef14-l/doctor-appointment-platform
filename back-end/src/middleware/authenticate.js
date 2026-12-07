import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../config/database.js";
import { UnauthorizedError, ForbiddenError } from "../shared/errors/AppError.js";
import { isTokenRevoked } from "../shared/utils/tokenBlacklist.js";
import { ACCOUNT_STATUSES } from "../shared/constants/enums.js";

function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  return authHeader.slice(7).trim() || null;
}

/**
 * Verifies the JWT Bearer token, ensures it has not been logged out,
 * and loads the current user snapshot from the database so role/status
 * changes take effect immediately.
 */
export async function authenticate(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return next(new UnauthorizedError("Authentication token is missing"));
  }

  if (isTokenRevoked(token)) {
    return next(new UnauthorizedError("Session has been logged out"));
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return next(new UnauthorizedError("Authentication token has expired", "TOKEN_EXPIRED"));
    }
    return next(new UnauthorizedError("Invalid authentication token", "INVALID_TOKEN"));
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      status: true,
    },
  });

  if (!user) {
    return next(new UnauthorizedError("User account no longer exists"));
  }

  if (user.status === ACCOUNT_STATUSES.SUSPENDED || user.status === ACCOUNT_STATUSES.REJECTED) {
    return next(
      new ForbiddenError(
        "Your account is suspended or rejected. Please contact support.",
        "ACCOUNT_DISABLED",
      ),
    );
  }

  req.user = user;
  req.authToken = token;
  req.authPayload = payload;
  return next();
}
