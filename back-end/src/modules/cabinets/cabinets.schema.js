import { z } from "zod";

export const upsertCabinetSchema = z.object({
  name: z.string().trim().min(2, "Cabinet name is required").max(120),
  address: z.string().trim().min(3, "Address is required").max(255),
  city: z.string().trim().min(2, "City / Wilaya is required").max(100),
  phone: z.string().trim().max(30).nullable().optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
  longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
});
