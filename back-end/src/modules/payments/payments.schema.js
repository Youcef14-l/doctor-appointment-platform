import { z } from "zod";
import { PAYMENT_METHODS, PAYMENT_STATUSES } from "../../shared/constants/enums.js";
import { uuidSchema } from "../../shared/validators/common.js";

export const processPaymentSchema = z.object({
  subscriptionId: uuidSchema,
  method: z.enum([
    PAYMENT_METHODS.CARD,
    PAYMENT_METHODS.BANK_TRANSFER,
    PAYMENT_METHODS.CASH,
    PAYMENT_METHODS.MOBILE_WALLET,
    PAYMENT_METHODS.OTHER,
  ]),
  provider: z.enum(["mock", "live"]).default("mock"),
  simulateOutcome: z
    .enum([PAYMENT_STATUSES.PENDING, PAYMENT_STATUSES.SUCCEEDED, PAYMENT_STATUSES.FAILED])
    .optional(),
});

export const verifyOfflinePaymentSchema = z.object({
  status: z.enum([PAYMENT_STATUSES.SUCCEEDED, PAYMENT_STATUSES.FAILED]),
  transactionReference: z.string().trim().min(3).max(100).optional(),
});
