import { prisma } from "../../config/database.js";
import { ACTIVE_APPOINTMENT_STATUSES, APPOINTMENT_STATUSES } from "../../shared/constants/enums.js";

const WEEKDAY_ORDER = {
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
  SUNDAY: 7,
};

export const availabilityRepository = {
  findDoctorSummary(doctorId) {
    return prisma.doctor.findUnique({
      where: { userId: doctorId },
      include: {
        user: {
          select: { id: true, status: true, firstName: true, lastName: true, email: true, phone: true },
        },
      },
    });
  },

  async findWeeklySchedules(doctorId, { activeOnly = false, weekday = undefined } = {}) {
    const rows = await prisma.weeklySchedule.findMany({
      where: {
        doctorId,
        ...(activeOnly ? { isActive: true } : {}),
        ...(weekday ? { dayOfWeek: weekday } : {}),
      },
      orderBy: [{ startTime: "asc" }],
    });
    return rows.sort(
      (a, b) =>
        (WEEKDAY_ORDER[a.dayOfWeek] || 99) - (WEEKDAY_ORDER[b.dayOfWeek] || 99) ||
        a.startTime.getTime() - b.startTime.getTime(),
    );
  },

  findScheduleById(id) {
    return prisma.weeklySchedule.findUnique({ where: { id } });
  },

  createSchedule(data) {
    return prisma.weeklySchedule.create({ data });
  },

  updateSchedule(id, data) {
    return prisma.weeklySchedule.update({ where: { id }, data });
  },

  deleteSchedule(id) {
    return prisma.weeklySchedule.delete({ where: { id } });
  },

  replaceAllSchedules(doctorId, items) {
    return prisma.$transaction(async (tx) => {
      await tx.weeklySchedule.deleteMany({ where: { doctorId } });
      if (items.length === 0) return [];
      await tx.weeklySchedule.createMany({
        data: items.map((item) => ({
          doctorId,
          ...item,
        })),
      });
      return tx.weeklySchedule.findMany({
        where: { doctorId },
        orderBy: [{ startTime: "asc" }],
      });
    });
  },

  findUnavailabilities(doctorId, { from, to } = {}) {
    return prisma.unavailability.findMany({
      where: {
        doctorId,
        ...(from && to
          ? {
              startAt: { lt: to },
              endAt: { gt: from },
            }
          : {}),
      },
      orderBy: { startAt: "asc" },
    });
  },

  findUnavailabilityById(id) {
    return prisma.unavailability.findUnique({ where: { id } });
  },

  /**
   * Creates an unavailability period. When `cancelConflicts` is true, acquires the
   * PostgreSQL transaction-scoped advisory lock (`lock_doctor_availability`) before
   * cancelling overlapping future active appointments and inserting the block.
   */
  createUnavailability({ doctorId, startAt, endAt, reason, cancelConflicts }) {
    if (!cancelConflicts) {
      return prisma.unavailability
        .create({
          data: { doctorId, startAt, endAt, reason },
        })
        .then((unavailability) => ({ unavailability, cancelledAppointments: [] }));
    }

    return prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT lock_doctor_availability(${doctorId}::uuid)`;

      const conflicts = await tx.appointment.findMany({
        where: {
          doctorId,
          status: { in: ACTIVE_APPOINTMENT_STATUSES },
          startAt: { lt: endAt },
          endAt: { gt: startAt },
          endAt: { gt: new Date() },
        },
        include: {
          patient: {
            include: {
              user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
            },
          },
          doctor: {
            include: {
              user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
            },
          },
        },
      });

      if (conflicts.length > 0) {
        await tx.appointment.updateMany({
          where: { id: { in: conflicts.map((c) => c.id) } },
          data: {
            status: APPOINTMENT_STATUSES.CANCELLED,
            cancellationReason: reason || "Indisponibilité exceptionnelle du médecin",
          },
        });
      }

      const unavailability = await tx.unavailability.create({
        data: { doctorId, startAt, endAt, reason },
      });

      return { unavailability, cancelledAppointments: conflicts };
    });
  },

  deleteUnavailability(id) {
    return prisma.unavailability.delete({ where: { id } });
  },

  findActiveAppointmentsInRange(doctorId, from, to) {
    return prisma.appointment.findMany({
      where: {
        doctorId,
        status: { in: ACTIVE_APPOINTMENT_STATUSES },
        startAt: { lt: to },
        endAt: { gt: from },
      },
      select: {
        id: true,
        startAt: true,
        endAt: true,
        status: true,
      },
      orderBy: { startAt: "asc" },
    });
  },
};
