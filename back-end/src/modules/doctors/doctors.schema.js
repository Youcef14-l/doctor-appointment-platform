import { z } from "zod";
import { dateOnlySchema, paginationQuerySchema, uuidSchema } from "../../shared/validators/common.js";

export const searchDoctorsQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
  specialtyId: uuidSchema.optional(),
  specialty: z.string().trim().max(100).optional(),
  city: z.string().trim().max(100).optional(),
  date: dateOnlySchema.optional(),
  maxFee: z.coerce.number().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  sort: z.enum(["rating", "fee_asc", "fee_desc", "name"]).default("rating"),
});

export const doctorSlotsQuerySchema = z.object({
  date: dateOnlySchema,
});
