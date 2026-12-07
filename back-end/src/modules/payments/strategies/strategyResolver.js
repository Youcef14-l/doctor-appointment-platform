import { PAYMENT_METHODS } from "../../../shared/constants/enums.js";
import { MockPaymentStrategy } from "./mockPayment.strategy.js";
import { OfflinePaymentStrategy } from "./offlinePayment.strategy.js";
import { UnconfiguredGatewayStrategy } from "./unconfiguredGateway.strategy.js";

/**
 * Selects the appropriate PaymentStrategy based on method and provider mode.
 */
export function resolvePaymentStrategy({ method, provider = "mock" }) {
  if (provider === "live") {
    return new UnconfiguredGatewayStrategy("Live Payment Gateway");
  }

  if (
    method === PAYMENT_METHODS.CASH ||
    method === PAYMENT_METHODS.BANK_TRANSFER
  ) {
    return new OfflinePaymentStrategy();
  }

  return new MockPaymentStrategy();
}
