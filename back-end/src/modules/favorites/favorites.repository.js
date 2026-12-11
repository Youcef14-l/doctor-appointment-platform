import { prisma } from "../../config/database.js";
import { ACCOUNT_STATUSES } from "../../shared/constants/enums.js";

export const favoritesRepository = {
  findActiveDoctorById(doctorId) {
    return prisma.doctor.findUnique({
      where: { userId: doctorId },
      include: {
        user: { select: { id: true, status: true } },
      },
    });
  },

  findByPatientId(patientId) {
    return prisma.favoriteDoctor.findMany({
      where: {
        patientId,
        doctor: {
          user: { status: ACCOUNT_STATUSES.ACTIVE },
        },
      },
      orderBy: { createdAt: "desc" },
      include: {
        doctor: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                status: true,
              },
            },
            specialty: true,
            cabinet: true,
            weeklySchedules: {
              where: { isActive: true },
              orderBy: { startTime: "asc" },
            },
          },
        },
      },
    });
  },

  upsert(patientId, doctorId) {
    return prisma.favoriteDoctor.upsert({
      where: {
        patientId_doctorId: { patientId, doctorId },
      },
      create: { patientId, doctorId },
      update: {},
    });
  },

  async remove(patientId, doctorId) {
    const result = await prisma.favoriteDoctor.deleteMany({
      where: { patientId, doctorId },
    });
    return result.count > 0;
  },
};
