import { APPOINTMENT_STATUSES, ROLES } from "../../shared/constants/enums.js";
import { ConflictError, ForbiddenError } from "../../shared/errors/AppError.js";

/**
 * State Pattern — Appointment Lifecycle Management.
 *
 * Mirrors the PostgreSQL `enforce_appointment_lifecycle` trigger so invalid
 * transitions and unauthorized role actions fail cleanly at the domain layer
 * before hitting database constraints.
 *
 * Allowed transitions:
 *   PLANNED   -> CONFIRMED (DOCTOR) | CANCELLED (PATIENT, DOCTOR)
 *   CONFIRMED -> COMPLETED (DOCTOR) | CANCELLED (PATIENT, DOCTOR) | ABSENT (DOCTOR)
 *   CANCELLED, COMPLETED, ABSENT -> terminal (no transitions)
 */

class AppointmentState {
  constructor(name, transitions) {
    this.name = name;
    this.transitions = transitions;
  }

  canTransitionTo(nextStatus) {
    return Boolean(this.transitions[nextStatus]);
  }

  getAllowedNextStatuses(actorRole) {
    return Object.entries(this.transitions)
      .filter(([, rule]) => rule.allowedRoles.includes(actorRole))
      .map(([status]) => status);
  }

  assertTransition({ nextStatus, actorRole, hasConsultation = false, hasEvaluation = false }) {
    if (this.name === nextStatus) {
      throw new ConflictError(`Appointment is already in status ${nextStatus}.`);
    }

    const rule = this.transitions[nextStatus];
    if (!rule) {
      throw new ConflictError(
        `Transition from ${this.name} to ${nextStatus} is not allowed.`,
        [],
        "INVALID_APPOINTMENT_TRANSITION",
      );
    }

    if (!rule.allowedRoles.includes(actorRole)) {
      throw new ForbiddenError(
        `Role ${actorRole} is not permitted to transition an appointment to ${nextStatus}.`,
      );
    }

    if (hasEvaluation && nextStatus !== APPOINTMENT_STATUSES.COMPLETED) {
      throw new ConflictError(
        "An appointment with an evaluation cannot change status.",
      );
    }

    if (
      hasConsultation &&
      [
        APPOINTMENT_STATUSES.PLANNED,
        APPOINTMENT_STATUSES.CANCELLED,
        APPOINTMENT_STATUSES.ABSENT,
      ].includes(nextStatus)
    ) {
      throw new ConflictError(
        "An appointment with a recorded consultation cannot be cancelled or marked absent.",
      );
    }
  }
}

const STATE_MAP = {
  [APPOINTMENT_STATUSES.PLANNED]: new AppointmentState(APPOINTMENT_STATUSES.PLANNED, {
    [APPOINTMENT_STATUSES.CONFIRMED]: {
      allowedRoles: [ROLES.DOCTOR],
    },
    [APPOINTMENT_STATUSES.CANCELLED]: {
      allowedRoles: [ROLES.PATIENT, ROLES.DOCTOR, ROLES.ADMIN],
    },
  }),

  [APPOINTMENT_STATUSES.CONFIRMED]: new AppointmentState(APPOINTMENT_STATUSES.CONFIRMED, {
    [APPOINTMENT_STATUSES.COMPLETED]: {
      allowedRoles: [ROLES.DOCTOR],
    },
    [APPOINTMENT_STATUSES.CANCELLED]: {
      allowedRoles: [ROLES.PATIENT, ROLES.DOCTOR, ROLES.ADMIN],
    },
    [APPOINTMENT_STATUSES.ABSENT]: {
      allowedRoles: [ROLES.DOCTOR],
    },
  }),

  [APPOINTMENT_STATUSES.CANCELLED]: new AppointmentState(APPOINTMENT_STATUSES.CANCELLED, {}),
  [APPOINTMENT_STATUSES.COMPLETED]: new AppointmentState(APPOINTMENT_STATUSES.COMPLETED, {}),
  [APPOINTMENT_STATUSES.ABSENT]: new AppointmentState(APPOINTMENT_STATUSES.ABSENT, {}),
};

export function getAppointmentState(status) {
  const state = STATE_MAP[status];
  if (!state) {
    throw new ConflictError(`Unknown appointment status: ${status}`);
  }
  return state;
}
