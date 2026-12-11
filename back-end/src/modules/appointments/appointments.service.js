import { appointmentsRepository } from "./appointments.repository.js";
import { getAppointmentState } from "./appointment.state.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../shared/errors/AppError.js";
import {
  ACCOUNT_STATUSES,
  ACTIVE_APPOINTMENT_STATUSES,
  APPOINTMENT_STATUSES,
  ROLES,
} from "../../shared/constants/enums.js";
import {
  algiersDateTimeToUtc,
  algiersDayBounds,
  toAlgiersParts,
  todayAlgiers,
} from "../../shared/utils/timezone.js";
import { buildPaginationMeta } from "../../shared/utils/pagination.js";
import { domainEventBus } from "../notifications/notifications.observers.js";
import { DOMAIN_EVENTS } from "../notifications/notifications.events.js";

function formatAppointment(appt) {
  const startParts = toAlgiersParts(appt.startAt);
  const endParts = toAlgiersParts(appt.endAt);
  const actorState = getAppointmentState(appt.status);

  return {
    id: appt.id,
    patientId: appt.patientId,
    doctorId: appt.doctorId,
    startAt: appt.startAt,
    endAt: appt.endAt,
    date: startParts.dateStr,
    startTime: startParts.timeStr,
    endTime: endParts.timeStr,
    status: appt.status,
    reason: appt.reason,
    cancellationReason: appt.cancellationReason,
    createdAt: appt.createdAt,
    updatedAt: appt.updatedAt,
    allowedDoctorTransitions: actorState.getAllowedNextStatuses(ROLES.DOCTOR),
    allowedPatientTransitions: actorState.getAllowedNextStatuses(ROLES.PATIENT),
    patient: appt.patient
      ? {
          id: appt.patient.userId,
          firstName: appt.patient.user?.firstName,
          lastName: appt.patient.user?.lastName,
          email: appt.patient.user?.email,
          phone: appt.patient.user?.phone,
        }
      : null,
    doctor: appt.doctor
      ? {
          id: appt.doctor.userId,
          firstName: appt.doctor.user?.firstName,
          lastName: appt.doctor.user?.lastName,
          profileImageUrl: appt.doctor.profileImageUrl || null,
          consultationFee: Number(appt.doctor.consultationFee),
          consultationDuration: appt.doctor.consultationDuration,
          specialty: appt.doctor.specialty,
          cabinet: appt.doctor.cabinet,
        }
      : null,
    consultation: appt.consultation || null,
    evaluation: appt.evaluation || null,
  };
}

function resolveStartEnd(dto, durationMinutes, now = new Date()) {
  const startAt = dto.startAt
    ? new Date(dto.startAt)
    : algiersDateTimeToUtc(dto.date, dto.startTime);

  if (Number.isNaN(startAt.getTime())) {
    throw new BadRequestError("Invalid appointment date or time.");
  }

  if (startAt.getTime() <= now.getTime()) {
    throw new BadRequestError("Cannot book or reschedule an appointment in the past.");
  }

  const endAt = new Date(startAt.getTime() + durationMinutes * 60 * 1000);
  return { startAt, endAt };
}

function buildAgendaBounds(view, dateStr) {
  const anchor = dateStr || todayAlgiers();
  const { startUtc } = algiersDayBounds(anchor);

  if (view === "day") {
    return {
      gte: startUtc,
      lt: new Date(startUtc.getTime() + 24 * 60 * 60 * 1000),
    };
  }
  if (view === "week") {
    const anchorMidday = algiersDateTimeToUtc(anchor, "12:00:00");
    const jsDay = anchorMidday.getUTCDay(); // 0=Sun..6=Sat
    const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
    const mondayStart = new Date(startUtc.getTime() + diffToMonday * 24 * 60 * 60 * 1000);
    return {
      gte: mondayStart,
      lt: new Date(mondayStart.getTime() + 7 * 24 * 60 * 60 * 1000),
    };
  }
  if (view === "month") {
    const [y, m] = anchor.split("-").map(Number);
    const firstStr = `${y}-${String(m).padStart(2, "0")}-01`;
    const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
    return {
      gte: algiersDateTimeToUtc(firstStr, "00:00:00"),
      lt: algiersDateTimeToUtc(nextMonth, "00:00:00"),
    };
  }
  return null;
}

export function createAppointmentsService(
  repo = appointmentsRepository,
  eventBus = domainEventBus,
) {
  return {
    async bookAppointment(patientUser, dto, now = new Date()) {
      if (patientUser.role !== ROLES.PATIENT) {
        throw new ForbiddenError("Only patient accounts can book appointments.");
      }
      if (patientUser.status !== ACCOUNT_STATUSES.ACTIVE) {
        throw new ForbiddenError("Your patient account is not active.");
      }

      const doctor = await repo.findDoctorForBooking(dto.doctorId);
      if (!doctor) {
        throw new NotFoundError("Doctor not found.");
      }
      if (doctor.user.status !== ACCOUNT_STATUSES.ACTIVE) {
        throw new BadRequestError("This doctor is not currently active.");
      }

      const { startAt, endAt } = resolveStartEnd(dto, doctor.consultationDuration, now);

      const created = await repo.createInTransaction({
        patientId: patientUser.id,
        doctorId: doctor.userId,
        startAt,
        endAt,
        reason: dto.reason,
      });

      const parts = toAlgiersParts(created.startAt);
      await eventBus.publish(
        DOMAIN_EVENTS.APPOINTMENT_CREATED,
        {
          appointment: created,
          doctorUser: created.doctor?.user,
          patientUser: created.patient?.user,
          slotLabel: `${parts.dateStr} à ${parts.timeStr}`,
        },
        `appt-created-${created.id}`,
      );

      return formatAppointment(created);
    },

    async listMyAppointments(user, query, pagination) {
      const isDoctor = user.role === ROLES.DOCTOR;
      const where = {
        ...(isDoctor ? { doctorId: user.id } : { patientId: user.id }),
        ...(query.status ? { status: query.status } : {}),
      };

      const now = new Date();
      if (query.timeframe === "upcoming") {
        where.status = query.status || { in: ACTIVE_APPOINTMENT_STATUSES };
        where.startAt = { gte: now };
      } else if (query.timeframe === "past") {
        where.OR = [
          { startAt: { lt: now } },
          {
            status: {
              in: [
                APPOINTMENT_STATUSES.COMPLETED,
                APPOINTMENT_STATUSES.CANCELLED,
                APPOINTMENT_STATUSES.ABSENT,
              ],
            },
          },
        ];
      }

      if (query.view && query.view !== "all") {
        const bounds = buildAgendaBounds(query.view, query.date);
        if (bounds) where.startAt = bounds;
      }

      if (query.q) {
        const text = query.q;
        where.AND = [
          {
            OR: [
              { reason: { contains: text, mode: "insensitive" } },
              {
                doctor: {
                  user: {
                    OR: [
                      { firstName: { contains: text, mode: "insensitive" } },
                      { lastName: { contains: text, mode: "insensitive" } },
                    ],
                  },
                },
              },
              {
                patient: {
                  user: {
                    OR: [
                      { firstName: { contains: text, mode: "insensitive" } },
                      { lastName: { contains: text, mode: "insensitive" } },
                    ],
                  },
                },
              },
            ],
          },
        ];
      }

      const { total, items } = await repo.findMany({
        where,
        orderBy: { startAt: query.timeframe === "upcoming" ? "asc" : "desc" },
        skip: pagination.skip,
        take: pagination.take,
      });

      return {
        items: items.map(formatAppointment),
        meta: buildPaginationMeta(total, pagination.page, pagination.limit),
      };
    },

    async getAppointmentById(user, appointmentId) {
      const appt = await repo.findById(appointmentId);
      if (!appt) {
        throw new NotFoundError("Appointment not found.");
      }

      const isOwner = appt.patientId === user.id || appt.doctorId === user.id;
      if (!isOwner && user.role !== ROLES.ADMIN) {
        throw new ForbiddenError("You are not authorized to view this appointment.");
      }

      return formatAppointment(appt);
    },

    async rescheduleAppointment(user, appointmentId, dto, now = new Date()) {
      const appt = await repo.findById(appointmentId);
      if (!appt) {
        throw new NotFoundError("Appointment not found.");
      }

      if (appt.patientId !== user.id && appt.doctorId !== user.id) {
        throw new ForbiddenError("You are not authorized to modify this appointment.");
      }

      if (!ACTIVE_APPOINTMENT_STATUSES.includes(appt.status)) {
        throw new ConflictError(
          `A ${appt.status} appointment cannot be rescheduled.`,
        );
      }

      if (appt.consultation) {
        throw new ConflictError(
          "An appointment with a recorded consultation cannot be rescheduled.",
        );
      }

      const { startAt, endAt } = resolveStartEnd(
        dto,
        appt.doctor.consultationDuration,
        now,
      );

      const updated = await repo.rescheduleInTransaction(appointmentId, {
        startAt,
        endAt,
        reason: dto.reason,
      });

      const parts = toAlgiersParts(updated.startAt);
      await eventBus.publish(DOMAIN_EVENTS.APPOINTMENT_MODIFIED, {
        appointment: updated,
        doctorUser: updated.doctor?.user,
        patientUser: updated.patient?.user,
        slotLabel: `${parts.dateStr} à ${parts.timeStr}`,
      });

      return formatAppointment(updated);
    },

    async updateAppointmentStatus(user, appointmentId, dto) {
      const appt = await repo.findById(appointmentId);
      if (!appt) {
        throw new NotFoundError("Appointment not found.");
      }

      const isPatient = user.role === ROLES.PATIENT && appt.patientId === user.id;
      const isDoctor = user.role === ROLES.DOCTOR && appt.doctorId === user.id;
      const isAdmin = user.role === ROLES.ADMIN;

      if (!isPatient && !isDoctor && !isAdmin) {
        throw new ForbiddenError("You are not authorized to update this appointment.");
      }

      const state = getAppointmentState(appt.status);
      state.assertTransition({
        nextStatus: dto.status,
        actorRole: user.role,
        hasConsultation: Boolean(appt.consultation),
        hasEvaluation: Boolean(appt.evaluation),
      });

      const updated = await repo.updateStatus(appointmentId, {
        status: dto.status,
        cancellationReason: dto.cancellationReason,
      });

      const parts = toAlgiersParts(updated.startAt);
      const slotLabel = `${parts.dateStr} à ${parts.timeStr}`;
      const eventPayload = {
        appointment: updated,
        doctorUser: updated.doctor?.user,
        patientUser: updated.patient?.user,
        slotLabel,
        cancelledByRole: user.role,
      };

      if (dto.status === APPOINTMENT_STATUSES.CONFIRMED) {
        await eventBus.publish(
          DOMAIN_EVENTS.APPOINTMENT_CONFIRMED,
          eventPayload,
          `appt-confirm-${updated.id}`,
        );
      } else if (dto.status === APPOINTMENT_STATUSES.CANCELLED) {
        await eventBus.publish(
          DOMAIN_EVENTS.APPOINTMENT_CANCELLED,
          eventPayload,
          `appt-cancel-${updated.id}`,
        );
      } else if (dto.status === APPOINTMENT_STATUSES.COMPLETED) {
        await eventBus.publish(
          DOMAIN_EVENTS.APPOINTMENT_COMPLETED,
          eventPayload,
          `appt-complete-${updated.id}`,
        );
      }

      return formatAppointment(updated);
    },
  };
}

export const appointmentsService = createAppointmentsService();
