import { PaymentStrategy } from "./payment.strategy.js";
import { AppError } from "../../../shared/errors/AppError.js";

/**
 * Placeholder Strategy for an unconfigured external payment gateway (e.g., CIB / EDAHABIA / Stripe).
 * Fails explicitly instead of fabricating real payment confirmation.
 */
export class UnconfiguredGatewayStrategy extends PaymentStrategy {
  constructor(providerName = "External Payment Gateway") {
    super();
    this.providerName = providerName;
  }

  async execute() {
    throw new AppError(
      `${this.providerName} credentials are not configured on this server.`,
      501,
      [],
      "PAYMENT_PROVIDER_UNCONFIGURED",
    );
  }
}
