import { paymentsRepository } from "./payments.repository.js";
import { resolvePaymentStrategy } from "./strategies/strategyResolver.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../shared/errors/AppError.js";
import { PAYMENT_STATUSES, SUBSCRIPTION_STATUSES } from "../../shared/constants/enums.js";
import { domainEventBus } from "../notifications/notifications.observers.js";
import { DOMAIN_EVENTS } from "../notifications/notifications.events.js";

function formatPayment(p) {
  return {
    ...p,
    amount: Number(p.amount),
  };
}

export function createPaymentsService(
  repo = paymentsRepository,
  strategyResolver = resolvePaymentStrategy,
  eventBus = domainEventBus,
) {
  return {
    async listMyPayments(doctorId) {
      const rows = await repo.findByDoctorId(doctorId);
      return rows.map(formatPayment);
    },

    async processSubscriptionPayment(doctorId, dto) {
      const subscription = await repo.findSubscriptionForPayment(dto.subscriptionId);
      if (!subscription) {
        throw new NotFoundError("Subscription not found.");
      }
      if (subscription.doctorId !== doctorId) {
        throw new ForbiddenError("You can only pay for your own subscription.");
      }
      if (subscription.status === SUBSCRIPTION_STATUSES.CANCELLED) {
        throw new ConflictError("Cannot pay for a cancelled subscription.");
      }
      if (subscription.status === SUBSCRIPTION_STATUSES.ACTIVE) {
        throw new ConflictError("This subscription is already active.");
      }
      if (Number(subscription.priceAtSubscription) <= 0) {
        throw new BadRequestError("Free plans do not require payment.");
      }

      const strategy = strategyResolver({
        method: dto.method,
        provider: dto.provider,
      });

      const pendingPaymentDraft = {
        subscriptionId: subscription.id,
        amount: subscription.priceAtSubscription,
        currency: subscription.currency,
        method: dto.method,
      };

      const result = await strategy.execute({
        payment: pendingPaymentDraft,
        subscription,
        options: { simulateOutcome: dto.simulateOutcome },
      });

      const { payment, subscription: updatedSub } =
        await repo.recordOutcomeAndActivateSubscription({
          createData: pendingPaymentDraft,
          subscriptionId: subscription.id,
          doctorId: subscription.doctorId,
          outcomeStatus: result.status,
          transactionReference: result.transactionReference,
          paidAt: result.paidAt,
        });

      if (updatedSub) {
        await eventBus.publish(
          DOMAIN_EVENTS.SUBSCRIPTION_ACTIVATED,
          {
            subscription: updatedSub,
            doctorUser: subscription.doctor?.user,
            planName: subscription.plan?.name,
          },
          `sub-active-${updatedSub.id}`,
        );
      }

      return {
        payment: formatPayment(payment),
        subscription: updatedSub
          ? {
              ...updatedSub,
              priceAtSubscription: Number(updatedSub.priceAtSubscription),
            }
          : null,
        isSimulated: result.isSimulated,
        providerMessage: result.message,
      };
    },

    async verifyPaymentByAdmin(paymentId, dto) {
      const existing = await repo.findById(paymentId);
      if (!existing) {
        throw new NotFoundError("Payment record not found.");
      }
      if (existing.status !== PAYMENT_STATUSES.PENDING) {
        throw new ConflictError(`Payment is already ${existing.status}.`);
      }

      const { payment, subscription } = await repo.recordOutcomeAndActivateSubscription({
        paymentId: existing.id,
        subscriptionId: existing.subscriptionId,
        doctorId: existing.subscription.doctorId,
        outcomeStatus: dto.status,
        transactionReference: dto.transactionReference,
        paidAt: dto.status === PAYMENT_STATUSES.SUCCEEDED ? new Date() : null,
      });

      if (subscription) {
        await eventBus.publish(
          DOMAIN_EVENTS.SUBSCRIPTION_ACTIVATED,
          {
            subscription,
            doctorUser: existing.subscription.doctor?.user,
            planName: existing.subscription.plan?.name,
          },
          `sub-active-${subscription.id}`,
        );
      }

      return {
        payment: formatPayment(payment),
        subscription,
      };
    },
  };
}

export const paymentsService = createPaymentsService();
