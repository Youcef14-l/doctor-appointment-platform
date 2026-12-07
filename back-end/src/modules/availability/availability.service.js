import { availabilityRepository } from "./availability.repository.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../shared/errors/AppError.js";
import { ACCOUNT_STATUSES } from "../../shared/constants/enums.js";
import {
  algiersDateTimeToUtc,
  algiersDayBounds,
  formatDbTime,
  getWeekdayForDate,
  minutesToTime,
  parseTimeToDbDate,
  timeToMinutes,
  toAlgiersParts,
} from "../../shared/utils/timezone.js";
import { domainEventBus } from "../notifications/notifications.observers.js";
import { DOMAIN_EVENTS } from "../notifications/notifications.events.js";

function formatScheduleRow(row) {
  return {
    id: row.id,
    doctorId: row.doctorId,
    dayOfWeek: row.dayOfWeek,
    startTime: formatDbTime(row.startTime),
    endTime: formatDbTime(row.endTime),
    isActive: row.isActive,
  };
}

/**
 * Pure slot computation algorithm in Africa/Algiers local wall-clock time.
 * Exported directly so unit tests can verify edge cases deterministically.
 *
 * @param {Object} params
 * @param {string} params.dateStr - YYYY-MM-DD in Africa/Algiers
 * @param {number} params.durationMinutes - Slot duration (5..240)
 * @param {Array<{ startTime: Date|string, endTime: Date|string, isActive: boolean }>} params.schedules
 * @param {Array<{ startAt: Date|string, endAt: Date|string }>} params.unavailabilities
 * @param {Array<{ startAt: Date|string, endAt: Date|string }>} params.appointments
 * @param {Date} [params.now]
 * @returns {Array<{ startTime: string, endTime: string, startAt: string, endAt: string, available: boolean, reason: string|null }>}
 */
export function computeAvailableSlots({
  dateStr,
  durationMinutes,
  schedules,
  unavailabilities,
  appointments,
  now = new Date(),
}) {
  if (!schedules || schedules.length === 0 || durationMinutes <= 0) {
    return [];
  }

  const normalizedUnavailabilities = unavailabilities.map((u) => ({
    startMs: new Date(u.startAt).getTime(),
    endMs: new Date(u.endAt).getTime(),
  }));

  const normalizedAppointments = appointments.map((a) => ({
    startMs: new Date(a.startAt).getTime(),
    endMs: new Date(a.endAt).getTime(),
  }));

  const nowMs = now.getTime();
  const slots = [];
  const seenStartTimes = new Set();

  for (const period of schedules) {
    if (period.isActive === false) continue;

    const startMin = timeToMinutes(formatDbTime(period.startTime));
    const endMin = timeToMinutes(formatDbTime(period.endTime));

    for (let cursor = startMin; cursor + durationMinutes <= endMin; cursor += durationMinutes) {
      const startTime = minutesToTime(cursor);
      const endTime = minutesToTime(cursor + durationMinutes);

      if (seenStartTimes.has(startTime)) continue;
      seenStartTimes.add(startTime);

      const startUtc = algiersDateTimeToUtc(dateStr, startTime);
      const endUtc = algiersDateTimeToUtc(dateStr, endTime);
      const slotStartMs = startUtc.getTime();
      const slotEndMs = endUtc.getTime();

      let available = true;
      let reason = null;

      if (slotStartMs <= nowMs) {
        available = false;
        reason = "PAST";
      } else if (
        normalizedUnavailabilities.some(
          (u) => u.startMs < slotEndMs && u.endMs > slotStartMs,
        )
      ) {
        available = false;
        reason = "UNAVAILABLE";
      } else if (
        normalizedAppointments.some(
          (a) => a.startMs < slotEndMs && a.endMs > slotStartMs,
        )
      ) {
        available = false;
        reason = "BOOKED";
      }

      slots.push({
        startTime,
        endTime,
        startAt: startUtc.toISOString(),
        endAt: endUtc.toISOString(),
        available,
        reason,
      });
    }
  }

  return slots.sort((a, b) => a.startTime.localeCompare(b.startTime));
}

function assertNoActiveScheduleOverlaps(schedules) {
  const byDay = new Map();
  for (const s of schedules) {
    if (!s.isActive) continue;
    if (!byDay.has(s.dayOfWeek)) byDay.set(s.dayOfWeek, []);
    byDay.get(s.dayOfWeek).push({
      start: timeToMinutes(s.startTime),
      end: timeToMinutes(s.endTime),
    });
  }

  for (const [day, intervals] of byDay.entries()) {
    intervals.sort((a, b) => a.start - b.start);
    for (let i = 1; i < intervals.length; i += 1) {
      if (intervals[i].start < intervals[i - 1].end) {
        throw new ConflictError(
          `Active working periods on ${day} cannot overlap.`,
        );
      }
    }
  }
}

export function createAvailabilityService(
  repo = availabilityRepository,
  eventBus = domainEventBus,
) {
  return {
    async getDoctorSlots(doctorId, dateStr, now = new Date()) {
      const doctor = await repo.findDoctorSummary(doctorId);
      if (!doctor) {
        throw new NotFoundError("Doctor not found.");
      }
      if (doctor.user.status !== ACCOUNT_STATUSES.ACTIVE) {
        throw new BadRequestError("This doctor is not currently active.");
      }

      const weekday = getWeekdayForDate(dateStr);
      const { startUtc, endUtc } = algiersDayBounds(dateStr);

      const [schedules, unavailabilities, appointments] = await Promise.all([
        repo.findWeeklySchedules(doctorId, { activeOnly: true, weekday }),
        repo.findUnavailabilities(doctorId, { from: startUtc, to: endUtc }),
        repo.findActiveAppointmentsInRange(doctorId, startUtc, endUtc),
      ]);

      const slots = computeAvailableSlots({
        dateStr,
        durationMinutes: doctor.consultationDuration,
        schedules,
        unavailabilities,
        appointments,
        now,
      });

      return {
        doctorId,
        date: dateStr,
        weekday,
        consultationDuration: doctor.consultationDuration,
        slots,
      };
    },

    async listMySchedules(doctorId) {
      const rows = await repo.findWeeklySchedules(doctorId);
      return rows.map(formatScheduleRow);
    },

    async addSchedulePeriod(doctorId, dto) {
      const created = await repo.createSchedule({
        doctorId,
        dayOfWeek: dto.dayOfWeek,
        startTime: parseTimeToDbDate(dto.startTime),
        endTime: parseTimeToDbDate(dto.endTime),
        isActive: dto.isActive ?? true,
      });
      return formatScheduleRow(created);
    },

    async updateSchedulePeriod(doctorId, scheduleId, dto) {
      const existing = await repo.findScheduleById(scheduleId);
      if (!existing) {
        throw new NotFoundError("Schedule period not found.");
      }
      if (existing.doctorId !== doctorId) {
        throw new ForbiddenError("You cannot modify another doctor's schedule.");
      }

      const nextStart = dto.startTime ?? formatDbTime(existing.startTime);
      const nextEnd = dto.endTime ?? formatDbTime(existing.endTime);
      if (nextStart >= nextEnd) {
        throw new BadRequestError("startTime must be strictly before endTime.");
      }

      const updated = await repo.updateSchedule(scheduleId, {
        ...(dto.dayOfWeek !== undefined ? { dayOfWeek: dto.dayOfWeek } : {}),
        ...(dto.startTime !== undefined ? { startTime: parseTimeToDbDate(dto.startTime) } : {}),
        ...(dto.endTime !== undefined ? { endTime: parseTimeToDbDate(dto.endTime) } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      });
      return formatScheduleRow(updated);
    },

    async deleteSchedulePeriod(doctorId, scheduleId) {
      const existing = await repo.findScheduleById(scheduleId);
      if (!existing) {
        throw new NotFoundError("Schedule period not found.");
      }
      if (existing.doctorId !== doctorId) {
        throw new ForbiddenError("You cannot delete another doctor's schedule.");
      }
      await repo.deleteSchedule(scheduleId);
      return { deleted: true };
    },

    async replaceWeeklySchedule(doctorId, schedules) {
      assertNoActiveScheduleOverlaps(schedules);
      const rows = await repo.replaceAllSchedules(
        doctorId,
        schedules.map((s) => ({
          dayOfWeek: s.dayOfWeek,
          startTime: parseTimeToDbDate(s.startTime),
          endTime: parseTimeToDbDate(s.endTime),
          isActive: s.isActive ?? true,
        })),
      );
      return rows.map(formatScheduleRow);
    },

    async listMyUnavailabilities(doctorId) {
      return repo.findUnavailabilities(doctorId);
    },

    async createUnavailability(doctorId, dto) {
      let startAt;
      let endAt;
      if (dto.date) {
        const bounds = algiersDayBounds(dto.date);
        startAt = bounds.startUtc;
        endAt = bounds.endUtc;
      } else {
        startAt = new Date(dto.startAt);
        endAt = new Date(dto.endAt);
      }

      if (startAt >= endAt) {
        throw new BadRequestError("Unavailability start must be strictly before end.");
      }

      const { unavailability, cancelledAppointments } = await repo.createUnavailability({
        doctorId,
        startAt,
        endAt,
        reason: dto.reason,
        cancelConflicts: Boolean(dto.cancelConflicts),
      });

      for (const appt of cancelledAppointments) {
        const parts = toAlgiersParts(appt.startAt);
        await eventBus.publish(
          DOMAIN_EVENTS.APPOINTMENT_CANCELLED,
          {
            appointment: {
              ...appt,
              cancellationReason: dto.reason || "Indisponibilité exceptionnelle du médecin",
            },
            doctorUser: appt.doctor?.user,
            patientUser: appt.patient?.user,
            slotLabel: `${parts.dateStr} à ${parts.timeStr}`,
            cancelledByRole: "DOCTOR",
          },
          `appt-cancel-${appt.id}`,
        );
      }

      return {
        unavailability,
        cancelledCount: cancelledAppointments.length,
      };
    },

    async deleteUnavailability(doctorId, unavailabilityId) {
      const existing = await repo.findUnavailabilityById(unavailabilityId);
      if (!existing) {
        throw new NotFoundError("Unavailability period not found.");
      }
      if (existing.doctorId !== doctorId) {
        throw new ForbiddenError("You cannot delete another doctor's unavailability.");
      }
      await repo.deleteUnavailability(unavailabilityId);
      return { deleted: true };
    },
  };
}

export const availabilityService = createAvailabilityService();
