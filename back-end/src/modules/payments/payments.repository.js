import { prisma } from "../../config/database.js";
import { PAYMENT_STATUSES, SUBSCRIPTION_STATUSES } from "../../shared/constants/enums.js";

export const paymentsRepository = {
  findSubscriptionForPayment(subscriptionId) {
    return prisma.subscription.findUnique({
      where: { id: subscriptionId },
      include: {
        plan: true,
        doctor: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
        payments: {
          orderBy: { createdAt: "desc" },
        },
      },
    });
  },

  findById(paymentId) {
    return prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        subscription: {
          include: {
            plan: true,
            doctor: {
              include: {
                user: { select: { id: true, firstName: true, lastName: true, email: true } },
              },
            },
          },
        },
      },
    });
  },

  findByDoctorId(doctorId) {
    return prisma.payment.findMany({
      where: {
        subscription: { doctorId },
      },
      orderBy: { createdAt: "desc" },
      include: {
        subscription: {
          select: {
            id: true,
            plan: { select: { name: true } },
          },
        },
      },
    });
  },

  createPayment({ subscriptionId, amount, currency, method, status, transactionReference, paidAt }) {
    return prisma.payment.create({
      data: {
        subscriptionId,
        amount,
        currency,
        method,
        status,
        transactionReference: transactionReference || null,
        paidAt: paidAt || null,
      },
    });
  },

  /**
   * Atomically updates payment status and activates the linked subscription
   * (first expiring any prior ACTIVE subscription for the doctor to satisfy
   * the unique partial index `subscription_one_active_per_doctor`).
   */
  recordOutcomeAndActivateSubscription({
    paymentId,
    createData,
    subscriptionId,
    doctorId,
    outcomeStatus,
    transactionReference,
    paidAt,
  }) {
    return prisma.$transaction(async (tx) => {
      let payment;
      if (paymentId) {
        payment = await tx.payment.update({
          where: { id: paymentId },
          data: {
            status: outcomeStatus,
            ...(transactionReference ? { transactionReference } : {}),
            ...(outcomeStatus === PAYMENT_STATUSES.SUCCEEDED ? { paidAt: paidAt || new Date() } : {}),
          },
        });
      } else {
        payment = await tx.payment.create({
          data: {
            ...createData,
            status: outcomeStatus,
            transactionReference: transactionReference || null,
            paidAt: outcomeStatus === PAYMENT_STATUSES.SUCCEEDED ? paidAt || new Date() : null,
          },
        });
      }

      let subscription = null;
      if (outcomeStatus === PAYMENT_STATUSES.SUCCEEDED) {
        await tx.subscription.updateMany({
          where: {
            doctorId,
            status: SUBSCRIPTION_STATUSES.ACTIVE,
            id: { not: subscriptionId },
          },
          data: { status: SUBSCRIPTION_STATUSES.EXPIRED },
        });

        subscription = await tx.subscription.update({
          where: { id: subscriptionId },
          data: { status: SUBSCRIPTION_STATUSES.ACTIVE },
          include: { plan: true },
        });
      }

      return { payment, subscription };
    });
  },
};
