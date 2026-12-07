import { z } from "zod";

export const createSpecialtySchema = z.object({
  name: z.string().trim().min(2, "Specialty name must be at least 2 characters").max(100),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
});

export const updateSpecialtySchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const listSpecialtiesQuerySchema = z.object({
  includeInactive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});
