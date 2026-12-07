import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getAppointmentState } from "../../src/modules/appointments/appointment.state.js";
import { APPOINTMENT_STATUSES, ROLES } from "../../src/shared/constants/enums.js";

describe("AppointmentState (State Pattern)", () => {
  it("allows PLANNED -> CONFIRMED by DOCTOR", () => {
    const state = getAppointmentState(APPOINTMENT_STATUSES.PLANNED);
    assert.doesNotThrow(() =>
      state.assertTransition({
        nextStatus: APPOINTMENT_STATUSES.CONFIRMED,
        actorRole: ROLES.DOCTOR,
      }),
    );
  });

  it("forbids PLANNED -> CONFIRMED by PATIENT", () => {
    const state = getAppointmentState(APPOINTMENT_STATUSES.PLANNED);
    assert.throws(
      () =>
        state.assertTransition({
          nextStatus: APPOINTMENT_STATUSES.CONFIRMED,
          actorRole: ROLES.PATIENT,
        }),
      (err) => err.statusCode === 403,
    );
  });

  it("allows PLANNED -> CANCELLED by PATIENT or DOCTOR", () => {
    const state = getAppointmentState(APPOINTMENT_STATUSES.PLANNED);
    assert.doesNotThrow(() =>
      state.assertTransition({
        nextStatus: APPOINTMENT_STATUSES.CANCELLED,
        actorRole: ROLES.PATIENT,
      }),
    );
    assert.doesNotThrow(() =>
      state.assertTransition({
        nextStatus: APPOINTMENT_STATUSES.CANCELLED,
        actorRole: ROLES.DOCTOR,
      }),
    );
  });

  it("forbids PLANNED -> COMPLETED directly without confirmation", () => {
    const state = getAppointmentState(APPOINTMENT_STATUSES.PLANNED);
    assert.throws(
      () =>
        state.assertTransition({
          nextStatus: APPOINTMENT_STATUSES.COMPLETED,
          actorRole: ROLES.DOCTOR,
        }),
      (err) => err.statusCode === 409,
    );
  });

  it("allows CONFIRMED -> COMPLETED or ABSENT by DOCTOR", () => {
    const state = getAppointmentState(APPOINTMENT_STATUSES.CONFIRMED);
    assert.doesNotThrow(() =>
      state.assertTransition({
        nextStatus: APPOINTMENT_STATUSES.COMPLETED,
        actorRole: ROLES.DOCTOR,
      }),
    );
    assert.doesNotThrow(() =>
      state.assertTransition({
        nextStatus: APPOINTMENT_STATUSES.ABSENT,
        actorRole: ROLES.DOCTOR,
      }),
    );
  });

  it("forbids cancelling CONFIRMED appointment when consultation exists", () => {
    const state = getAppointmentState(APPOINTMENT_STATUSES.CONFIRMED);
    assert.throws(
      () =>
        state.assertTransition({
          nextStatus: APPOINTMENT_STATUSES.CANCELLED,
          actorRole: ROLES.DOCTOR,
          hasConsultation: true,
        }),
      (err) => err.statusCode === 409,
    );
  });

  it("treats COMPLETED, CANCELLED, and ABSENT as terminal states", () => {
    for (const terminal of [
      APPOINTMENT_STATUSES.COMPLETED,
      APPOINTMENT_STATUSES.CANCELLED,
      APPOINTMENT_STATUSES.ABSENT,
    ]) {
      const state = getAppointmentState(terminal);
      assert.deepEqual(state.getAllowedNextStatuses(ROLES.DOCTOR), []);
      assert.throws(
        () =>
          state.assertTransition({
            nextStatus: APPOINTMENT_STATUSES.CONFIRMED,
            actorRole: ROLES.DOCTOR,
          }),
        (err) => err.statusCode === 409,
      );
    }
  });
});
