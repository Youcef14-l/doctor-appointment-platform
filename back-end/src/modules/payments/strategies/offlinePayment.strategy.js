import crypto from "node:crypto";
import { PaymentStrategy } from "./payment.strategy.js";
import { PAYMENT_STATUSES } from "../../../shared/constants/enums.js";

/**
 * Offline / Manual Verification Strategy (CASH, BANK_TRANSFER).
 * Records a pending payment reference that must be verified by an administrator
 * before activating the associated subscription.
 */
export class OfflinePaymentStrategy extends PaymentStrategy {
  async execute({ payment }) {
    const reference =
      payment.transactionReference ||
      `OFFLINE-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    return {
      status: PAYMENT_STATUSES.PENDING,
      transactionReference: reference,
      paidAt: null,
      isSimulated: false,
      message: "Offline payment recorded and awaiting administrator confirmation.",
    };
  }
}
