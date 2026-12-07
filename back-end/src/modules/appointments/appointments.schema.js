import { z } from "zod";
import { APPOINTMENT_STATUSES, ROLES } from "../../shared/constants/enums.js";
import {
  dateOnlySchema,
  paginationQuerySchema,
  timeHHMMSchema,
  uuidSchema,
} from "../../shared/validators/common.js";

export const createAppointmentSchema = z
  .object({
    doctorId: uuidSchema,
    date: dateOnlySchema.optional(),
    startTime: timeHHMMSchema.optional(),
    startAt: z.string().datetime({ offset: true }).optional(),
    reason: z.string().trim().max(500).optional(),
  })
  .refine(
    (d) => Boolean(d.startAt) || (Boolean(d.date) && Boolean(d.startTime)),
    {
      message: "Provide either startAt or both date (YYYY-MM-DD) and startTime (HH:mm)",
    },
  );

export const rescheduleAppointmentSchema = z
  .object({
    date: dateOnlySchema.optional(),
    startTime: timeHHMMSchema.optional(),
    startAt: z.string().datetime({ offset: true }).optional(),
    reason: z.string().trim().max(500).optional(),
  })
  .refine(
    (d) => Boolean(d.startAt) || (Boolean(d.date) && Boolean(d.startTime)),
    {
      message: "Provide either startAt or both date (YYYY-MM-DD) and startTime (HH:mm)",
    },
  );

export const updateAppointmentStatusSchema = z
  .object({
    status: z.enum([
      APPOINTMENT_STATUSES.CONFIRMED,
      APPOINTMENT_STATUSES.CANCELLED,
      APPOINTMENT_STATUSES.COMPLETED,
      APPOINTMENT_STATUSES.ABSENT,
    ]),
    cancellationReason: z.string().trim().max(500).optional(),
  })
  .refine(
    (d) => d.status === APPOINTMENT_STATUSES.CANCELLED || !d.cancellationReason,
    {
      message: "cancellationReason can only be provided when status is CANCELLED",
      path: ["cancellationReason"],
    },
  );

export const listAppointmentsQuerySchema = paginationQuerySchema.extend({
  status: z
    .enum([
      APPOINTMENT_STATUSES.PLANNED,
      APPOINTMENT_STATUSES.CONFIRMED,
      APPOINTMENT_STATUSES.CANCELLED,
      APPOINTMENT_STATUSES.COMPLETED,
      APPOINTMENT_STATUSES.ABSENT,
    ])
    .optional(),
  timeframe: z.enum(["upcoming", "past", "all"]).optional(),
  view: z.enum(["day", "week", "month", "all"]).optional(),
  date: dateOnlySchema.optional(),
  q: z.string().trim().max(100).optional(),
  roleScope: z.enum([ROLES.PATIENT, ROLES.DOCTOR]).optional(),
});
