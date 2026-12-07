import { z } from "zod";
import { WEEKDAYS } from "../../shared/constants/enums.js";
import { dateOnlySchema, timeHHMMSchema } from "../../shared/validators/common.js";

const weekdayEnum = z.enum(WEEKDAYS);

export const schedulePeriodSchema = z
  .object({
    dayOfWeek: weekdayEnum,
    startTime: timeHHMMSchema,
    endTime: timeHHMMSchema,
    isActive: z.boolean().default(true),
  })
  .refine((d) => d.startTime < d.endTime, {
    message: "startTime must be strictly before endTime",
    path: ["endTime"],
  });

export const updateSchedulePeriodSchema = z
  .object({
    dayOfWeek: weekdayEnum.optional(),
    startTime: timeHHMMSchema.optional(),
    endTime: timeHHMMSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (d) => !d.startTime || !d.endTime || d.startTime < d.endTime,
    {
      message: "startTime must be strictly before endTime",
      path: ["endTime"],
    },
  );

export const replaceWeeklyScheduleSchema = z.object({
  schedules: z.array(schedulePeriodSchema).max(35),
});

export const createUnavailabilitySchema = z
  .object({
    date: dateOnlySchema.optional(),
    startAt: z.string().datetime({ offset: true }).optional(),
    endAt: z.string().datetime({ offset: true }).optional(),
    reason: z.string().trim().max(300).optional(),
    cancelConflicts: z.boolean().default(false),
  })
  .refine(
    (d) => Boolean(d.date) || (Boolean(d.startAt) && Boolean(d.endAt)),
    {
      message: "Provide either a whole-day date (YYYY-MM-DD) or startAt + endAt timestamps",
    },
  );

export const availableSlotsQuerySchema = z.object({
  date: dateOnlySchema,
});
