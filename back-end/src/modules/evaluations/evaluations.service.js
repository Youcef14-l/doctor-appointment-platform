import { evaluationsRepository } from "./evaluations.repository.js";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../shared/errors/AppError.js";
import { APPOINTMENT_STATUSES, ROLES } from "../../shared/constants/enums.js";

function formatDoctorEvaluation(ev) {
  const pUser = ev.appointment?.patient?.user;
  return {
    id: ev.id,
    appointmentId: ev.appointmentId,
    rating: ev.rating,
    comment: ev.comment,
    evaluatedAt: ev.evaluatedAt,
    authorName: pUser
      ? `${pUser.firstName} ${pUser.lastName?.charAt(0) || ""}.`
      : "Patient",
  };
}

export function createEvaluationsService(repo = evaluationsRepository) {
  return {
    async submitEvaluation(patientId, dto) {
      const appt = await repo.findAppointmentForEvaluation(dto.appointmentId);
      if (!appt) {
        throw new NotFoundError("Appointment not found.");
      }
      if (appt.patientId !== patientId) {
        throw new ForbiddenError("You can only evaluate your own appointments.");
      }
      if (appt.status !== APPOINTMENT_STATUSES.COMPLETED) {
        throw new ConflictError("Only completed appointments can be evaluated.");
      }
      if (appt.evaluation) {
        throw new ConflictError("You have already evaluated this appointment.");
      }

      return repo.create(dto);
    },

    async updateEvaluation(patientId, evaluationId, dto) {
      const existing = await repo.findById(evaluationId);
      if (!existing) {
        throw new NotFoundError("Evaluation not found.");
      }
      if (existing.appointment.patientId !== patientId) {
        throw new ForbiddenError("You can only edit your own evaluations.");
      }

      return repo.update(evaluationId, {
        ...(dto.rating !== undefined ? { rating: dto.rating } : {}),
        ...(dto.comment !== undefined ? { comment: dto.comment } : {}),
      });
    },

    async deleteEvaluation(user, evaluationId) {
      const existing = await repo.findById(evaluationId);
      if (!existing) {
        throw new NotFoundError("Evaluation not found.");
      }

      const isOwner = existing.appointment.patientId === user.id;
      const isAdmin = user.role === ROLES.ADMIN;
      if (!isOwner && !isAdmin) {
        throw new ForbiddenError("You are not authorized to delete this evaluation.");
      }

      await repo.delete(evaluationId);
      return { deleted: true };
    },

    async getDoctorEvaluations(doctorId) {
      const rows = await repo.findByDoctor(doctorId);
      const count = rows.length;
      const averageRating =
        count > 0
          ? Number((rows.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(2))
          : 0;

      return {
        doctorId,
        averageRating,
        reviewCount: count,
        items: rows.map(formatDoctorEvaluation),
      };
    },

    async listMyEvaluations(user) {
      if (user.role === ROLES.DOCTOR) {
        return this.getDoctorEvaluations(user.id);
      }
      const rows = await repo.findByPatient(user.id);
      return {
        items: rows.map((ev) => ({
          id: ev.id,
          appointmentId: ev.appointmentId,
          rating: ev.rating,
          comment: ev.comment,
          evaluatedAt: ev.evaluatedAt,
          doctor: ev.appointment?.doctor
            ? {
                id: ev.appointment.doctor.userId,
                firstName: ev.appointment.doctor.user?.firstName,
                lastName: ev.appointment.doctor.user?.lastName,
                specialty: ev.appointment.doctor.specialty?.name,
              }
            : null,
        })),
      };
    },

    async getHighlights() {
      const rows = await repo.findRecentHighlights(6);
      return rows.map((ev) => ({
        id: ev.id,
        doctorId: ev.appointment?.doctorId,
        rating: ev.rating,
        comment: ev.comment,
        evaluatedAt: ev.evaluatedAt,
        authorName: ev.appointment?.patient?.user
          ? `${ev.appointment.patient.user.firstName} ${ev.appointment.patient.user.lastName?.charAt(0) || ""}.`
          : "Patient",
      }));
    },
  };
}

export const evaluationsService = createEvaluationsService();
