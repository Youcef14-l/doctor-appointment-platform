import { prisma } from "../../config/database.js";
import {
  ACCOUNT_STATUSES,
  APPOINTMENT_STATUSES,
  PAYMENT_STATUSES,
  ROLES,
  SUBSCRIPTION_STATUSES,
} from "../../shared/constants/enums.js";

export const administrationRepository = {
  async getPlatformStats() {
    const sevenDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
    sevenDaysAgo.setUTCHours(0, 0, 0, 0);

    const [
      totalUsers,
      totalDoctors,
      activeDoctors,
      pendingDoctors,
      totalPatients,
      totalAppointments,
      confirmedAppointments,
      completedAppointments,
      activeSubscriptions,
      totalEvaluations,
      revenueAgg,
      recentAppointments,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.doctor.count(),
      prisma.user.count({ where: { role: ROLES.DOCTOR, status: ACCOUNT_STATUSES.ACTIVE } }),
      prisma.user.count({ where: { role: ROLES.DOCTOR, status: ACCOUNT_STATUSES.PENDING } }),
      prisma.patient.count(),
      prisma.appointment.count(),
      prisma.appointment.count({ where: { status: APPOINTMENT_STATUSES.CONFIRMED } }),
      prisma.appointment.count({ where: { status: APPOINTMENT_STATUSES.COMPLETED } }),
      prisma.subscription.count({ where: { status: SUBSCRIPTION_STATUSES.ACTIVE } }),
      prisma.evaluation.count(),
      prisma.payment.aggregate({
        where: { status: PAYMENT_STATUSES.SUCCEEDED },
        _sum: { amount: true },
      }),
      prisma.appointment.findMany({
        where: { startAt: { gte: sevenDaysAgo } },
        select: { startAt: true },
      }),
    ]);

    return {
      counts: {
        totalUsers,
        totalDoctors,
        activeDoctors,
        pendingDoctors,
        totalPatients,
        totalAppointments,
        confirmedAppointments,
        completedAppointments,
        activeSubscriptions,
        totalEvaluations,
        totalRevenue: Number(revenueAgg._sum.amount || 0),
      },
      recentAppointments,
    };
  },

  async findUsers({ where, skip, take }) {
    const [total, items] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          role: true,
          status: true,
          createdAt: true,
          patient: true,
          doctor: {
            include: {
              specialty: true,
              cabinet: true,
            },
          },
        },
      }),
    ]);
    return { total, items };
  },

  findUserById(id) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        status: true,
        doctor: true,
      },
    });
  },

  updateDoctorAccountStatus({ doctorId, status, adminId }) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: doctorId },
        data: { status },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          role: true,
          status: true,
        },
      });

      const doctor = await tx.doctor.update({
        where: { userId: doctorId },
        data:
          status === ACCOUNT_STATUSES.ACTIVE
            ? { verifiedAt: new Date(), verifiedById: adminId }
            : { verifiedAt: null, verifiedById: null },
        include: {
          specialty: true,
          cabinet: true,
        },
      });

      return { ...user, doctor };
    });
  },

  updateUserStatus(userId, status) {
    return prisma.user.update({
      where: { id: userId },
      data: { status },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        status: true,
      },
    });
  },

  async findAppointments({ where, skip, take }) {
    const [total, items] = await Promise.all([
      prisma.appointment.count({ where }),
      prisma.appointment.findMany({
        where,
        skip,
        take,
        orderBy: { startAt: "desc" },
        include: {
          patient: {
            include: {
              user: { select: { id: true, firstName: true, lastName: true, email: true } },
            },
          },
          doctor: {
            include: {
              user: { select: { id: true, firstName: true, lastName: true, email: true } },
              specialty: true,
            },
          },
        },
      }),
    ]);
    return { total, items };
  },

  async findSubscriptions({ skip, take }) {
    const [total, items] = await Promise.all([
      prisma.subscription.count(),
      prisma.subscription.findMany({
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: {
          plan: true,
          doctor: {
            include: {
              user: { select: { id: true, firstName: true, lastName: true, email: true } },
            },
          },
        },
      }),
    ]);
    return { total, items };
  },

  async findPayments({ skip, take }) {
    const [total, items] = await Promise.all([
      prisma.payment.count(),
      prisma.payment.findMany({
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: {
          subscription: {
            include: {
              plan: { select: { name: true } },
              doctor: {
                include: {
                  user: { select: { id: true, firstName: true, lastName: true, email: true } },
                },
              },
            },
          },
        },
      }),
    ]);
    return { total, items };
  },
};
