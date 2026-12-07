import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createEvaluationsService } from "../../src/modules/evaluations/evaluations.service.js";
import { createSubscriptionsService } from "../../src/modules/subscriptions/subscriptions.service.js";
import { createPaymentsService } from "../../src/modules/payments/payments.service.js";
import { MockPaymentStrategy } from "../../src/modules/payments/strategies/mockPayment.strategy.js";
import { OfflinePaymentStrategy } from "../../src/modules/payments/strategies/offlinePayment.strategy.js";
import { UnconfiguredGatewayStrategy } from "../../src/modules/payments/strategies/unconfiguredGateway.strategy.js";
import { DomainEventBus } from "../../src/modules/notifications/notifications.observers.js";
import {
  APPOINTMENT_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  SUBSCRIPTION_STATUSES,
} from "../../src/shared/constants/enums.js";

describe("Evaluations, Subscriptions, Payments & Notifications", () => {
  it("allows evaluation only by patient owner of a COMPLETED appointment without existing evaluation", async () => {
    const repo = {
      findAppointmentForEvaluation: async (id) => {
        if (id === "planned") {
          return { id, patientId: "p1", status: APPOINTMENT_STATUSES.PLANNED, evaluation: null };
        }
        if (id === "duplicate") {
          return {
            id,
            patientId: "p1",
            status: APPOINTMENT_STATUSES.COMPLETED,
            evaluation: { id: "ev1" },
          };
        }
        return { id, patientId: "p1", status: APPOINTMENT_STATUSES.COMPLETED, evaluation: null };
      },
      create: async (dto) => ({ id: "ev-new", ...dto }),
    };

    const service = createEvaluationsService(repo);

    await assert.rejects(
      () => service.submitEvaluation("other-patient", { appointmentId: "ok", rating: 5 }),
      (err) => err.statusCode === 403,
    );

    await assert.rejects(
      () => service.submitEvaluation("p1", { appointmentId: "planned", rating: 5 }),
      (err) => err.statusCode === 409,
    );

    await assert.rejects(
      () => service.submitEvaluation("p1", { appointmentId: "duplicate", rating: 5 }),
      (err) => err.statusCode === 409,
    );

    const created = await service.submitEvaluation("p1", {
      appointmentId: "ok",
      rating: 5,
      comment: "Excellent",
    });
    assert.equal(created.rating, 5);
  });

  it("creates PENDING subscription for paid plan and activates on MockPaymentStrategy SUCCEEDED", async () => {
    const bus = new DomainEventBus();
    let notified = 0;
    bus.subscribe("SUBSCRIPTION_ACTIVATED", () => {
      notified += 1;
    });

    const subRepo = {
      findPlanById: async () => ({
        id: "plan-1",
        name: "Professionnel",
        price: 4500,
        currency: "DZD",
        durationMonths: 1,
        maxAppointments: 150,
        isActive: true,
      }),
      createSubscription: async (data) => ({
        id: "sub-1",
        ...data,
        plan: { name: "Professionnel", price: 4500 },
        payments: [],
      }),
    };

    const subService = createSubscriptionsService(subRepo, bus);
    const createdSub = await subService.subscribeToPlan({ id: "doc-1" }, "plan-1");
    assert.equal(createdSub.status, SUBSCRIPTION_STATUSES.PENDING);

    const payRepo = {
      findSubscriptionForPayment: async () => ({
        id: "sub-1",
        doctorId: "doc-1",
        status: SUBSCRIPTION_STATUSES.PENDING,
        priceAtSubscription: 4500,
        currency: "DZD",
        plan: { name: "Professionnel" },
        doctor: { user: { id: "doc-1", email: "doc@test.dz" } },
      }),
      recordOutcomeAndActivateSubscription: async ({ outcomeStatus, transactionReference, paidAt }) => ({
        payment: {
          id: "pay-1",
          amount: 4500,
          currency: "DZD",
          status: outcomeStatus,
          transactionReference,
          paidAt,
        },
        subscription:
          outcomeStatus === PAYMENT_STATUSES.SUCCEEDED
            ? {
                id: "sub-1",
                status: SUBSCRIPTION_STATUSES.ACTIVE,
                priceAtSubscription: 4500,
                endDate: new Date("2027-01-01"),
              }
            : null,
      }),
    };

    const payService = createPaymentsService(
      payRepo,
      () => new MockPaymentStrategy(),
      bus,
    );

    const payResult = await payService.processSubscriptionPayment("doc-1", {
      subscriptionId: "sub-1",
      method: PAYMENT_METHODS.CARD,
      simulateOutcome: PAYMENT_STATUSES.SUCCEEDED,
    });

    assert.equal(payResult.payment.status, PAYMENT_STATUSES.SUCCEEDED);
    assert.equal(payResult.subscription.status, SUBSCRIPTION_STATUSES.ACTIVE);
    assert.equal(payResult.isSimulated, true);
    assert.equal(notified, 1);
  });

  it("handles OfflinePaymentStrategy and UnconfiguredGatewayStrategy properly", async () => {
    const offline = new OfflinePaymentStrategy();
    const res = await offline.execute({ payment: {} });
    assert.equal(res.status, PAYMENT_STATUSES.PENDING);
    assert.equal(res.isSimulated, false);

    const live = new UnconfiguredGatewayStrategy("CIB");
    await assert.rejects(() => live.execute({}), (err) => err.statusCode === 501);
  });

  it("deduplicates notifications published with the same dedupeKey", async () => {
    const bus = new DomainEventBus();
    let count = 0;
    bus.subscribe("APPOINTMENT_CONFIRMED", () => {
      count += 1;
    });

    await bus.publish("APPOINTMENT_CONFIRMED", { id: 1 }, "unique-key-1");
    await bus.publish("APPOINTMENT_CONFIRMED", { id: 1 }, "unique-key-1");
    assert.equal(count, 1);
  });
});
