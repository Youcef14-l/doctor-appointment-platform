import { z } from "zod";
import { uuidSchema } from "../../shared/validators/common.js";

export const createConsultationSchema = z
  .object({
    appointmentId: uuidSchema,
    startedAt: z.string().datetime({ offset: true }).optional(),
    endedAt: z.string().datetime({ offset: true }).nullable().optional(),
    report: z.string().trim().max(5000).nullable().optional(),
    markCompleted: z.boolean().default(true),
  })
  .refine(
    (d) =>
      !d.startedAt ||
      !d.endedAt ||
      new Date(d.startedAt).getTime() <= new Date(d.endedAt).getTime(),
    {
      message: "startedAt must be before or equal to endedAt",
      path: ["endedAt"],
    },
  );

export const updateConsultationSchema = z.object({
  endedAt: z.string().datetime({ offset: true }).nullable().optional(),
  report: z.string().trim().max(5000).nullable().optional(),
});

export const appointmentIdParamSchema = z.object({
  appointmentId: uuidSchema,
});
