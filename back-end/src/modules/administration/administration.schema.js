import { z } from "zod";
import { ACCOUNT_STATUSES, APPOINTMENT_STATUSES, ROLES } from "../../shared/constants/enums.js";
import { paginationQuerySchema } from "../../shared/validators/common.js";

export const listAdminUsersQuerySchema = paginationQuerySchema.extend({
  role: z.enum([ROLES.PATIENT, ROLES.DOCTOR, ROLES.ADMIN]).optional(),
  status: z
    .enum([
      ACCOUNT_STATUSES.PENDING,
      ACCOUNT_STATUSES.ACTIVE,
      ACCOUNT_STATUSES.SUSPENDED,
      ACCOUNT_STATUSES.REJECTED,
    ])
    .optional(),
  q: z.string().trim().max(100).optional(),
});

export const updateAccountStatusSchema = z.object({
  status: z.enum([
    ACCOUNT_STATUSES.PENDING,
    ACCOUNT_STATUSES.ACTIVE,
    ACCOUNT_STATUSES.SUSPENDED,
    ACCOUNT_STATUSES.REJECTED,
  ]),
});

export const listAdminAppointmentsQuerySchema = paginationQuerySchema.extend({
  status: z
    .enum([
      APPOINTMENT_STATUSES.PLANNED,
      APPOINTMENT_STATUSES.CONFIRMED,
      APPOINTMENT_STATUSES.CANCELLED,
      APPOINTMENT_STATUSES.COMPLETED,
      APPOINTMENT_STATUSES.ABSENT,
    ])
    .optional(),
  q: z.string().trim().max(100).optional(),
});
