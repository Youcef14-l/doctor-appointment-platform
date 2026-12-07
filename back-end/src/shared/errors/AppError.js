/**
 * Base operational error class for predictable HTTP error responses.
 */
export class AppError extends Error {
  /**
   * @param {string} message - Safe user-facing error message
   * @param {number} statusCode - HTTP status code
   * @param {Array<Object>} [errors] - Optional detailed field/rule errors
   * @param {string} [code] - Optional stable machine-readable code
   */
  constructor(message, statusCode = 500, errors = [], code = "APP_ERROR") {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.errors = errors;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Invalid request", errors = [], code = "BAD_REQUEST") {
    super(message, 400, errors, code);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required", code = "UNAUTHORIZED") {
    super(message, 401, [], code);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action", code = "FORBIDDEN") {
    super(message, 403, [], code);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found", code = "NOT_FOUND") {
    super(message, 404, [], code);
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource conflict", errors = [], code = "CONFLICT") {
    super(message, 409, errors, code);
  }
}

export class ValidationError extends AppError {
  constructor(message = "Validation failed", errors = []) {
    super(message, 422, errors, "VALIDATION_ERROR");
  }
}

const MASANTE_ERROR_MAP = {
  MASANTE_E_OUTSIDE_SCHEDULE: {
    status: 400,
    message: "The selected slot is outside the doctor's working hours.",
  },
  MASANTE_E_DOCTOR_UNAVAILABLE: {
    status: 409,
    message: "The doctor is unavailable during the selected time slot.",
  },
  MASANTE_E_CROSSES_MIDNIGHT: {
    status: 400,
    message: "An appointment must start and end on the same day.",
  },
  MASANTE_E_DOCTOR_NOT_ACTIVE: {
    status: 400,
    message: "This doctor account is not currently active.",
  },
  MASANTE_E_PATIENT_NOT_ACTIVE: {
    status: 403,
    message: "Your patient account is not active.",
  },
  MASANTE_E_BAD_INITIAL_STATUS: {
    status: 400,
    message: "A new appointment must start with status PLANNED.",
  },
  MASANTE_E_BAD_TRANSITION: {
    status: 409,
    message: "This appointment status transition is not allowed.",
  },
  MASANTE_E_HAS_CONSULTATION: {
    status: 409,
    message: "This appointment already has a recorded consultation and cannot be changed this way.",
  },
  MASANTE_E_HAS_EVALUATION: {
    status: 409,
    message: "This appointment already has an evaluation and cannot change status.",
  },
  MASANTE_E_FROZEN: {
    status: 409,
    message: "Completed, cancelled, or absent appointments cannot be rescheduled.",
  },
  MASANTE_E_HAS_APPOINTMENTS: {
    status: 409,
    message: "Active future appointments exist in this period. Cancel or move them first.",
  },
  MASANTE_E_CONSULTATION_STATUS: {
    status: 409,
    message: "Consultations can only be recorded for CONFIRMED or COMPLETED appointments.",
  },
  MASANTE_E_EVALUATION_STATUS: {
    status: 409,
    message: "Only COMPLETED appointments can be evaluated.",
  },
  MASANTE_E_IMMUTABLE: {
    status: 400,
    message: "This protected field cannot be modified.",
  },
  MASANTE_E_ROLE_MISMATCH: {
    status: 400,
    message: "User role does not match the requested profile type.",
  },
  MASANTE_E_MISSING_PROFILE: {
    status: 400,
    message: "User profile record is required.",
  },
};

/**
 * Translates Prisma and PostgreSQL constraint errors into safe AppError instances.
 * Ensures exclusion constraints (23P01) and custom triggers (MASANTE_E_*) return
 * clean domain responses without exposing SQL internals.
 *
 * @param {unknown} err
 * @returns {AppError|null}
 */
export function mapDatabaseError(err) {
  if (!err || typeof err !== "object") return null;

  const rawMessage = String(err.message || "");
  for (const [code, mapped] of Object.entries(MASANTE_ERROR_MAP)) {
    if (rawMessage.includes(code)) {
      return new AppError(mapped.message, mapped.status, [], code);
    }
  }

  // PostgreSQL exclusion constraint violation (overlapping appointments or schedules)
  if (err.code === "23P01" || rawMessage.includes("23P01") || rawMessage.includes("exclusion constraint")) {
    if (rawMessage.includes("weekly_schedule_no_overlap")) {
      return new ConflictError(
        "This working period overlaps an existing active schedule for the same weekday.",
        [],
        "SCHEDULE_OVERLAP",
      );
    }
    if (rawMessage.includes("appointment_patient_no_overlap")) {
      return new ConflictError(
        "You already have another active appointment overlapping this time slot.",
        [],
        "PATIENT_SLOT_CONFLICT",
      );
    }
    return new ConflictError(
      "This appointment slot is no longer available.",
      [],
      "SLOT_UNAVAILABLE",
    );
  }

  // PostgreSQL unique violation via raw query or trigger
  if (err.code === "23505" || rawMessage.includes("subscription_one_active_per_doctor")) {
    return new ConflictError(
      "A conflicting active record already exists.",
      [],
      "UNIQUE_VIOLATION",
    );
  }

  // Prisma known request errors
  if (err.code === "P2002") {
    const target = Array.isArray(err.meta?.target) ? err.meta.target.join(", ") : "field";
    return new ConflictError(`A record with this ${target} already exists.`, [], "UNIQUE_VIOLATION");
  }
  if (err.code === "P2003") {
    return new BadRequestError("Referenced resource does not exist or cannot be removed while in use.", [], "FOREIGN_KEY_ERROR");
  }
  if (err.code === "P2025") {
    return new NotFoundError("Requested record was not found.");
  }

  return null;
}
