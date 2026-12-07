import { prisma } from "../../config/database.js";

export const evaluationsRepository = {
  findAppointmentForEvaluation(appointmentId) {
    return prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        evaluation: true,
      },
    });
  },

  findById(id) {
    return prisma.evaluation.findUnique({
      where: { id },
      include: {
        appointment: true,
      },
    });
  },

  create({ appointmentId, rating, comment }) {
    return prisma.evaluation.create({
      data: {
        appointmentId,
        rating,
        comment: comment || null,
      },
    });
  },

  update(id, data) {
    return prisma.evaluation.update({
      where: { id },
      data,
    });
  },

  delete(id) {
    return prisma.evaluation.delete({
      where: { id },
    });
  },

  findByDoctor(doctorId) {
    return prisma.evaluation.findMany({
      where: {
        appointment: { doctorId },
      },
      orderBy: { evaluatedAt: "desc" },
      include: {
        appointment: {
          select: {
            id: true,
            startAt: true,
            patient: {
              select: {
                user: {
                  select: { firstName: true, lastName: true },
                },
              },
            },
          },
        },
      },
    });
  },

  findByPatient(patientId) {
    return prisma.evaluation.findMany({
      where: {
        appointment: { patientId },
      },
      orderBy: { evaluatedAt: "desc" },
      include: {
        appointment: {
          select: {
            id: true,
            startAt: true,
            doctor: {
              select: {
                userId: true,
                specialty: true,
                user: {
                  select: { firstName: true, lastName: true },
                },
              },
            },
          },
        },
      },
    });
  },

  findRecentHighlights(limit = 6) {
    return prisma.evaluation.findMany({
      where: {
        rating: { gte: 4 },
        comment: { not: null },
      },
      orderBy: { evaluatedAt: "desc" },
      take: limit,
      include: {
        appointment: {
          select: {
            doctorId: true,
            patient: {
              select: {
                user: {
                  select: { firstName: true, lastName: true },
                },
              },
            },
          },
        },
      },
    });
  },
};
