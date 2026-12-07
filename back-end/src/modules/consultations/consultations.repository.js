import { prisma } from "../../config/database.js";
import { APPOINTMENT_STATUSES } from "../../shared/constants/enums.js";

export const consultationsRepository = {
  findAppointmentWithConsultation(appointmentId) {
    return prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        consultation: true,
        patient: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
        doctor: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
      },
    });
  },

  findById(id) {
    return prisma.consultation.findUnique({
      where: { id },
      include: {
        appointment: true,
      },
    });
  },

  createConsultationAndOptionallyComplete({
    appointmentId,
    startedAt,
    endedAt,
    report,
    completeAppointment,
  }) {
    return prisma.$transaction(async (tx) => {
      const consultation = await tx.consultation.create({
        data: {
          appointmentId,
          startedAt,
          endedAt: endedAt ?? null,
          report: report ?? null,
        },
      });

      let updatedAppointment = null;
      if (completeAppointment) {
        updatedAppointment = await tx.appointment.update({
          where: { id: appointmentId },
          data: { status: APPOINTMENT_STATUSES.COMPLETED },
        });
      }

      return { consultation, updatedAppointment };
    });
  },

  updateById(id, data) {
    return prisma.consultation.update({
      where: { id },
      data,
    });
  },
};
