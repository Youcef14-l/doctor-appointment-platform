import { prisma } from "../../config/database.js";
import { SUBSCRIPTION_STATUSES } from "../../shared/constants/enums.js";

export const subscriptionsRepository = {
  findPlans({ activeOnly = true } = {}) {
    return prisma.subscriptionPlan.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      orderBy: [{ price: "asc" }, { durationMonths: "asc" }],
    });
  },

  findPlanById(id) {
    return prisma.subscriptionPlan.findUnique({ where: { id } });
  },

  findPlanByName(name) {
    return prisma.subscriptionPlan.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    });
  },

  createPlan(data) {
    return prisma.subscriptionPlan.create({ data });
  },

  updatePlan(id, data) {
    return prisma.subscriptionPlan.update({ where: { id }, data });
  },

  async expireOutdatedForDoctor(doctorId, todayDate) {
    await prisma.subscription.updateMany({
      where: {
        doctorId,
        status: SUBSCRIPTION_STATUSES.ACTIVE,
        endDate: { lt: todayDate },
      },
      data: { status: SUBSCRIPTION_STATUSES.EXPIRED },
    });
  },

  findSubscriptionsByDoctor(doctorId) {
    return prisma.subscription.findMany({
      where: { doctorId },
      orderBy: { createdAt: "desc" },
      include: {
        plan: true,
        payments: {
          orderBy: { createdAt: "desc" },
        },
      },
    });
  },

  findSubscriptionById(id) {
    return prisma.subscription.findUnique({
      where: { id },
      include: {
        plan: true,
        payments: true,
        doctor: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
      },
    });
  },

  createSubscription({
    doctorId,
    planId,
    startDate,
    endDate,
    status,
    priceAtSubscription,
    currency,
    maxAppointments,
    activateImmediately,
  }) {
    return prisma.$transaction(async (tx) => {
      if (activateImmediately) {
        await tx.subscription.updateMany({
          where: { doctorId, status: SUBSCRIPTION_STATUSES.ACTIVE },
          data: { status: SUBSCRIPTION_STATUSES.EXPIRED },
        });
      }

      return tx.subscription.create({
        data: {
          doctorId,
          planId,
          startDate,
          endDate,
          status,
          priceAtSubscription,
          currency,
          maxAppointments,
        },
        include: {
          plan: true,
          payments: true,
        },
      });
    });
  },

  updateStatus(id, status) {
    return prisma.subscription.update({
      where: { id },
      data: { status },
      include: { plan: true },
    });
  },
};
