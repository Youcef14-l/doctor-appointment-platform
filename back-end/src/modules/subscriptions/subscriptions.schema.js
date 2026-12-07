import { z } from "zod";
import { uuidSchema } from "../../shared/validators/common.js";

export const createSubscriptionSchema = z.object({
  planId: uuidSchema,
});

export const createPlanSchema = z.object({
  name: z.string().trim().min(2).max(100),
  price: z.coerce.number().min(0).max(1000000),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).default("DZD"),
  durationMonths: z.coerce.number().int().min(1).max(60).default(1),
  maxAppointments: z.coerce.number().int().min(1).nullable().optional(),
  isActive: z.boolean().default(true),
});

export const updatePlanSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  price: z.coerce.number().min(0).max(1000000).optional(),
  durationMonths: z.coerce.number().int().min(1).max(60).optional(),
  maxAppointments: z.coerce.number().int().min(1).nullable().optional(),
  isActive: z.boolean().optional(),
});
