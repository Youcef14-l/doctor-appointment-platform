import { prisma } from "../../config/database.js";
import { APPOINTMENT_STATUSES } from "../../shared/constants/enums.js";

const APPOINTMENT_INCLUDE = {
  patient: {
    include: {
      user: {
        select: { id: true, firstName: true, lastName: true, email: true, phone: true, status: true },
      },
    },
  },
  doctor: {
    include: {
      user: {
        select: { id: true, firstName: true, lastName: true, email: true, phone: true, status: true },
      },
      specialty: true,
      cabinet: true,
    },
  },
  consultation: true,
  evaluation: true,
};

export const appointmentsRepository = {
  findDoctorForBooking(doctorId) {
    return prisma.doctor.findUnique({
      where: { userId: doctorId },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true, phone: true, status: true },
        },
        specialty: true,
        cabinet: true,
      },
    });
  },

  findById(id) {
    return prisma.appointment.findUnique({
      where: { id },
      include: APPOINTMENT_INCLUDE,
    });
  },

  /**
   * Creates an appointment inside a READ COMMITTED transaction.
   * PostgreSQL triggers + GiST exclusion constraints atomically prevent double booking,
   * booking outside schedules, or booking during unavailability periods.
   */
  createInTransaction({ patientId, doctorId, startAt, endAt, reason }) {
    return prisma.$transaction(async (tx) => {
      return tx.appointment.create({
        data: {
          patientId,
          doctorId,
          startAt,
          endAt,
          status: APPOINTMENT_STATUSES.PLANNED,
          reason: reason || undefined,
        },
        include: APPOINTMENT_INCLUDE,
      });
    });
  },

  rescheduleInTransaction(id, { startAt, endAt, reason }) {
    return prisma.$transaction(async (tx) => {
      return tx.appointment.update({
        where: { id },
        data: {
          startAt,
          endAt,
          ...(reason !== undefined ? { reason } : {}),
        },
        include: APPOINTMENT_INCLUDE,
      });
    });
  },

  updateStatus(id, { status, cancellationReason }) {
    return prisma.appointment.update({
      where: { id },
      data: {
        status,
        cancellationReason:
          status === APPOINTMENT_STATUSES.CANCELLED
            ? cancellationReason || null
            : null,
      },
      include: APPOINTMENT_INCLUDE,
    });
  },

  async findMany({ where, orderBy = { startAt: "desc" }, skip = 0, take = 20 }) {
    const [total, items] = await Promise.all([
      prisma.appointment.count({ where }),
      prisma.appointment.findMany({
        where,
        orderBy,
        skip,
        take,
        include: APPOINTMENT_INCLUDE,
      }),
    ]);
    return { total, items };
  },
};
