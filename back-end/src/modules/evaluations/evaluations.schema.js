import { z } from "zod";
import { uuidSchema } from "../../shared/validators/common.js";

export const createEvaluationSchema = z.object({
  appointmentId: uuidSchema,
  rating: z.coerce.number().int().min(1, "Rating must be at least 1").max(5, "Rating must be at most 5"),
  comment: z.string().trim().max(1500).optional(),
});

export const updateEvaluationSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5).optional(),
  comment: z.string().trim().max(1500).nullable().optional(),
});

export const doctorIdParamSchema = z.object({
  doctorId: uuidSchema,
});
