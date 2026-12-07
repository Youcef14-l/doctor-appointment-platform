import crypto from "node:crypto";
import { PaymentStrategy } from "./payment.strategy.js";
import { PAYMENT_STATUSES } from "../../../shared/constants/enums.js";
import { env } from "../../../config/env.js";
import { BadRequestError } from "../../../shared/errors/AppError.js";

/**
 * Development / Sandbox Mock Payment Strategy.
 *
 * Used ONLY when no live payment gateway credentials are configured.
 * Supports explicit simulated outcomes ("SUCCEEDED" or "FAILED") in non-production
 * environments so the checkout flow and failure paths can be tested safely.
 * Never processes real money or card numbers.
 */
export class MockPaymentStrategy extends PaymentStrategy {
  async execute({ payment, options = {} }) {
    if (env.NODE_ENV === "production") {
      throw new BadRequestError(
        "Mock payment adapter cannot be used in production without a configured payment provider.",
      );
    }

    const requestedOutcome = options.simulateOutcome || PAYMENT_STATUSES.PENDING;
    const reference = `MOCK-${crypto.randomBytes(4).toString("hex").toUpperCase()}-${Date.now().toString().slice(-4)}`;

    if (requestedOutcome === PAYMENT_STATUSES.SUCCEEDED) {
      return {
        status: PAYMENT_STATUSES.SUCCEEDED,
        transactionReference: reference,
        paidAt: new Date(),
        isSimulated: true,
        message: "Simulated payment succeeded (development mock adapter; no real charge).",
      };
    }

    if (requestedOutcome === PAYMENT_STATUSES.FAILED) {
      return {
        status: PAYMENT_STATUSES.FAILED,
        transactionReference: reference,
        paidAt: null,
        isSimulated: true,
        message: "Simulated payment failed (development mock adapter).",
      };
    }

    return {
      status: PAYMENT_STATUSES.PENDING,
      transactionReference: reference,
      paidAt: null,
      isSimulated: true,
      message: "Payment initiated and awaiting verification.",
    };
  }
}
