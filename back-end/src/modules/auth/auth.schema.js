import { z } from "zod";
import { emailSchema, passwordSchema, uuidSchema } from "../../shared/validators/common.js";
import { GENDERS, ROLES } from "../../shared/constants/enums.js";

const baseRegistrationFields = {
  firstName: z.string().trim().min(2, "First name must be at least 2 characters").max(80),
  lastName: z.string().trim().min(2, "Last name must be at least 2 characters").max(80),
  email: emailSchema,
  phone: z.string().trim().min(8, "Phone number is required").max(30),
  password: passwordSchema,
};

export const registerPatientSchema = z.object({
  ...baseRegistrationFields,
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be YYYY-MM-DD")
    .optional(),
  address: z.string().trim().max(255).optional(),
  gender: z.enum([GENDERS.MALE, GENDERS.FEMALE]).optional(),
});

export const registerDoctorSchema = z
  .object({
    ...baseRegistrationFields,
    specialtyId: uuidSchema.optional(),
    specialtyName: z.string().trim().min(2).max(100).optional(),
    licenseNumber: z.string().trim().min(3, "License number is required").max(80),
    biography: z.string().trim().max(2000).optional(),
    consultationFee: z.coerce.number().min(0).max(100000).default(2000),
    consultationDuration: z.coerce.number().int().min(5).max(240).default(30),
    cabinet: z
      .object({
        name: z.string().trim().min(2).max(120),
        address: z.string().trim().min(3).max(255),
        city: z.string().trim().min(2).max(100),
        phone: z.string().trim().max(30).optional(),
        description: z.string().trim().max(1000).optional(),
      })
      .optional(),
  })
  .refine((data) => Boolean(data.specialtyId || data.specialtyName), {
    message: "Either specialtyId or specialtyName is required",
    path: ["specialtyId"],
  });

export const unifiedRegisterSchema = z.discriminatedUnion("role", [
  registerPatientSchema.extend({ role: z.literal(ROLES.PATIENT) }),
  z.object({
    role: z.literal(ROLES.DOCTOR),
    ...baseRegistrationFields,
    specialtyId: uuidSchema.optional(),
    specialtyName: z.string().trim().min(2).max(100).optional(),
    licenseNumber: z.string().trim().min(3, "License number is required").max(80),
    biography: z.string().trim().max(2000).optional(),
    consultationFee: z.coerce.number().min(0).max(100000).default(2000),
    consultationDuration: z.coerce.number().int().min(5).max(240).default(30),
    cabinet: z
      .object({
        name: z.string().trim().min(2).max(120),
        address: z.string().trim().min(3).max(255),
        city: z.string().trim().min(2).max(100),
        phone: z.string().trim().max(30).optional(),
        description: z.string().trim().max(1000).optional(),
      })
      .optional(),
  }),
]);

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: passwordSchema,
});

export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(2).max(80).optional(),
  lastName: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().min(8).max(30).optional(),
  // Patient fields
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be YYYY-MM-DD")
    .nullable()
    .optional(),
  address: z.string().trim().max(255).nullable().optional(),
  gender: z.enum([GENDERS.MALE, GENDERS.FEMALE]).nullable().optional(),
  // Doctor fields
  biography: z.string().trim().max(2000).nullable().optional(),
  specialtyId: uuidSchema.optional(),
  consultationFee: z.coerce.number().min(0).max(100000).optional(),
  consultationDuration: z.coerce.number().int().min(5).max(240).optional(),
});
