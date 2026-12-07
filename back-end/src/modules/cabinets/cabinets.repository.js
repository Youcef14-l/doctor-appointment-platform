import { prisma } from "../../config/database.js";
import { ACTIVE_APPOINTMENT_STATUSES } from "../../shared/constants/enums.js";

export const cabinetsRepository = {
  findByDoctorId(doctorId) {
    return prisma.cabinet.findUnique({
      where: { doctorId },
    });
  },

  upsertForDoctor(doctorId, data) {
    return prisma.cabinet.upsert({
      where: { doctorId },
      create: {
        doctorId,
        ...data,
      },
      update: data,
    });
  },

  countActiveFutureAppointments(doctorId) {
    return prisma.appointment.count({
      where: {
        doctorId,
        status: { in: ACTIVE_APPOINTMENT_STATUSES },
        endAt: { gt: new Date() },
      },
    });
  },

  deleteByDoctorId(doctorId) {
    return prisma.cabinet.delete({
      where: { doctorId },
    });
  },
};
