import { subscriptionsRepository } from "./subscriptions.repository.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../shared/errors/AppError.js";
import { SUBSCRIPTION_STATUSES } from "../../shared/constants/enums.js";
import { domainEventBus } from "../notifications/notifications.observers.js";
import { DOMAIN_EVENTS } from "../notifications/notifications.events.js";

function formatPlan(p) {
  return {
    ...p,
    price: Number(p.price),
  };
}

function formatSubscription(s) {
  return {
    ...s,
    priceAtSubscription: Number(s.priceAtSubscription),
    plan: s.plan ? formatPlan(s.plan) : null,
    payments: (s.payments || []).map((p) => ({
      ...p,
      amount: Number(p.amount),
    })),
  };
}

export function addMonthsUtc(date, months) {
  const result = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, date.getUTCDate()));
  return result;
}

export function createSubscriptionsService(
  repo = subscriptionsRepository,
  eventBus = domainEventBus,
) {
  return {
    async listPlans({ includeInactive = false } = {}) {
      const plans = await repo.findPlans({ activeOnly: !includeInactive });
      return plans.map(formatPlan);
    },

    async createPlan(dto) {
      const existing = await repo.findPlanByName(dto.name);
      if (existing) {
        throw new ConflictError("A subscription plan with this name already exists.");
      }
      const plan = await repo.createPlan(dto);
      return formatPlan(plan);
    },

    async updatePlan(planId, dto) {
      const existing = await repo.findPlanById(planId);
      if (!existing) {
        throw new NotFoundError("Subscription plan not found.");
      }
      if (dto.name && dto.name.toLowerCase() !== existing.name.toLowerCase()) {
        const dup = await repo.findPlanByName(dto.name);
        if (dup) throw new ConflictError("Another plan with this name already exists.");
      }
      const updated = await repo.updatePlan(planId, dto);
      return formatPlan(updated);
    },

    async getMySubscriptions(doctorId) {
      const now = new Date();
      const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      await repo.expireOutdatedForDoctor(doctorId, todayUtc);

      const list = await repo.findSubscriptionsByDoctor(doctorId);
      const formatted = list.map(formatSubscription);
      const active =
        formatted.find((s) => s.status === SUBSCRIPTION_STATUSES.ACTIVE) || null;
      return {
        active,
        history: formatted,
      };
    },

    async subscribeToPlan(doctorUser, planId) {
      const plan = await repo.findPlanById(planId);
      if (!plan || !plan.isActive) {
        throw new BadRequestError("Selected subscription plan is unavailable.");
      }

      const now = new Date();
      const startDate = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
      );
      const endDate = addMonthsUtc(startDate, plan.durationMonths);
      const isFree = Number(plan.price) === 0;

      const subscription = await repo.createSubscription({
        doctorId: doctorUser.id,
        planId: plan.id,
        startDate,
        endDate,
        status: isFree ? SUBSCRIPTION_STATUSES.ACTIVE : SUBSCRIPTION_STATUSES.PENDING,
        priceAtSubscription: plan.price,
        currency: plan.currency,
        maxAppointments: plan.maxAppointments,
        activateImmediately: isFree,
      });

      if (isFree) {
        await eventBus.publish(
          DOMAIN_EVENTS.SUBSCRIPTION_ACTIVATED,
          {
            subscription,
            doctorUser,
            planName: plan.name,
          },
          `sub-active-${subscription.id}`,
        );
      }

      return formatSubscription(subscription);
    },

    async cancelMySubscription(doctorId, subscriptionId) {
      const existing = await repo.findSubscriptionById(subscriptionId);
      if (!existing) {
        throw new NotFoundError("Subscription not found.");
      }
      if (existing.doctorId !== doctorId) {
        throw new ForbiddenError("You can only cancel your own subscriptions.");
      }
      if (
        existing.status === SUBSCRIPTION_STATUSES.CANCELLED ||
        existing.status === SUBSCRIPTION_STATUSES.EXPIRED
      ) {
        throw new ConflictError(`Subscription is already ${existing.status}.`);
      }

      const updated = await repo.updateStatus(
        subscriptionId,
        SUBSCRIPTION_STATUSES.CANCELLED,
      );

      await eventBus.publish(
        DOMAIN_EVENTS.SUBSCRIPTION_CANCELLED,
        {
          subscription: updated,
          doctorUser: existing.doctor?.user,
          planName: existing.plan?.name,
        },
        `sub-cancel-${updated.id}`,
      );

      return formatSubscription(updated);
    },
  };
}

export const subscriptionsService = createSubscriptionsService();
