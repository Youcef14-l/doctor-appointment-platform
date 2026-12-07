import { consultationsRepository } from "./consultations.repository.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../shared/errors/AppError.js";
import { APPOINTMENT_STATUSES } from "../../shared/constants/enums.js";
import { toAlgiersParts } from "../../shared/utils/timezone.js";
import { domainEventBus } from "../notifications/notifications.observers.js";
import { DOMAIN_EVENTS } from "../notifications/notifications.events.js";

export function createConsultationsService(
  repo = consultationsRepository,
  eventBus = domainEventBus,
) {
  return {
    async recordConsultation(doctorId, dto) {
      const appt = await repo.findAppointmentWithConsultation(dto.appointmentId);
      if (!appt) {
        throw new NotFoundError("Appointment not found.");
      }
      if (appt.doctorId !== doctorId) {
        throw new ForbiddenError("You can only record consultations for your own appointments.");
      }
      if (
        appt.status !== APPOINTMENT_STATUSES.CONFIRMED &&
        appt.status !== APPOINTMENT_STATUSES.COMPLETED
      ) {
        throw new ConflictError(
          "Consultations can only be recorded for CONFIRMED or COMPLETED appointments.",
        );
      }
      if (appt.consultation) {
        throw new ConflictError("A consultation has already been recorded for this appointment.");
      }

      const startedAt = dto.startedAt ? new Date(dto.startedAt) : new Date();
      const endedAt = dto.endedAt ? new Date(dto.endedAt) : dto.markCompleted ? new Date() : null;
      if (endedAt && startedAt.getTime() > endedAt.getTime()) {
        throw new BadRequestError("Consultation start time cannot be after end time.");
      }

      const completeAppointment =
        Boolean(dto.markCompleted) && appt.status === APPOINTMENT_STATUSES.CONFIRMED;

      const { consultation } = await repo.createConsultationAndOptionallyComplete({
        appointmentId: appt.id,
        startedAt,
        endedAt,
        report: dto.report,
        completeAppointment,
      });

      if (completeAppointment) {
        const parts = toAlgiersParts(appt.startAt);
        await eventBus.publish(
          DOMAIN_EVENTS.APPOINTMENT_COMPLETED,
          {
            appointment: appt,
            doctorUser: appt.doctor?.user,
            patientUser: appt.patient?.user,
            slotLabel: `${parts.dateStr} à ${parts.timeStr}`,
          },
          `appt-complete-${appt.id}`,
        );
      }

      return consultation;
    },

    async updateConsultation(doctorId, consultationId, dto) {
      const existing = await repo.findById(consultationId);
      if (!existing) {
        throw new NotFoundError("Consultation not found.");
      }
      if (existing.appointment.doctorId !== doctorId) {
        throw new ForbiddenError("You are not authorized to update this consultation.");
      }

      const nextEndedAt =
        dto.endedAt === undefined ? existing.endedAt : dto.endedAt ? new Date(dto.endedAt) : null;
      if (nextEndedAt && existing.startedAt.getTime() > nextEndedAt.getTime()) {
        throw new BadRequestError("Consultation end time cannot be before start time.");
      }

      return repo.updateById(consultationId, {
        ...(dto.endedAt !== undefined ? { endedAt: nextEndedAt } : {}),
        ...(dto.report !== undefined ? { report: dto.report } : {}),
      });
    },

    async getByAppointmentId(user, appointmentId) {
      const appt = await repo.findAppointmentWithConsultation(appointmentId);
      if (!appt) {
        throw new NotFoundError("Appointment not found.");
      }
      // Medical data is strictly restricted to the patient and doctor of this appointment
      if (appt.doctorId !== user.id && appt.patientId !== user.id) {
        throw new ForbiddenError("Access to this medical consultation is restricted.");
      }
      if (!appt.consultation) {
        throw new NotFoundError("No consultation recorded for this appointment yet.");
      }
      return appt.consultation;
    },
  };
}

export const consultationsService = createConsultationsService();
