import { prisma } from "../../config/database.js";
import { ACCOUNT_STATUSES, ROLES } from "../../shared/constants/enums.js";

const SAFE_USER_SELECT = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  role: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  patient: true,
  doctor: {
    include: {
      specialty: true,
      cabinet: true,
    },
  },
  administrator: true,
};

export const authRepository = {
  findByEmail(email) {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        patient: true,
        doctor: {
          include: {
            specialty: true,
            cabinet: true,
          },
        },
        administrator: true,
      },
    });
  },

  findProfileById(userId) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: SAFE_USER_SELECT,
    });
  },

  findSpecialtyByIdOrName({ specialtyId, specialtyName }) {
    if (specialtyId) {
      return prisma.specialty.findUnique({ where: { id: specialtyId } });
    }
    return prisma.specialty.findFirst({
      where: {
        name: { equals: specialtyName, mode: "insensitive" },
      },
    });
  },

  /**
   * Creates User + Patient in a single atomic transaction (Prisma nested write),
   * satisfying the PostgreSQL DEFERRED constraint trigger `user_requires_profile`.
   */
  createPatientUser({
    email,
    passwordHash,
    firstName,
    lastName,
    phone,
    dateOfBirth,
    address,
    gender,
  }) {
    return prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        firstName,
        lastName,
        phone,
        role: ROLES.PATIENT,
        status: ACCOUNT_STATUSES.ACTIVE,
        patient: {
          create: {
            dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
            address: address || undefined,
            gender: gender || undefined,
          },
        },
      },
      select: SAFE_USER_SELECT,
    });
  },

  /**
   * Creates User + Doctor (and optional Cabinet) in one atomic transaction.
   * Doctors start in PENDING status until an administrator verifies their license.
   */
  createDoctorUser({
    email,
    passwordHash,
    firstName,
    lastName,
    phone,
    specialtyId,
    licenseNumber,
    biography,
    consultationFee,
    consultationDuration,
    cabinet,
  }) {
    return prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        firstName,
        lastName,
        phone,
        role: ROLES.DOCTOR,
        status: ACCOUNT_STATUSES.PENDING,
        doctor: {
          create: {
            specialtyId,
            licenseNumber,
            biography: biography || undefined,
            consultationFee,
            consultationDuration,
            ...(cabinet
              ? {
                  cabinet: {
                    create: {
                      name: cabinet.name,
                      address: cabinet.address,
                      city: cabinet.city,
                      phone: cabinet.phone || undefined,
                      description: cabinet.description || undefined,
                    },
                  },
                }
              : {}),
          },
        },
      },
      select: SAFE_USER_SELECT,
    });
  },

  findUserPasswordHash(userId) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, passwordHash: true },
    });
  },

  updatePasswordHash(userId, passwordHash) {
    return prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
      select: { id: true },
    });
  },

  updateUserAndProfile(userId, role, userData, profileData) {
    return prisma.$transaction(async (tx) => {
      if (Object.keys(userData).length > 0) {
        await tx.user.update({
          where: { id: userId },
          data: userData,
        });
      }

      if (role === ROLES.PATIENT && Object.keys(profileData).length > 0) {
        await tx.patient.update({
          where: { userId },
          data: profileData,
        });
      } else if (role === ROLES.DOCTOR && Object.keys(profileData).length > 0) {
        await tx.doctor.update({
          where: { userId },
          data: profileData,
        });
      }

      return tx.user.findUnique({
        where: { id: userId },
        select: SAFE_USER_SELECT,
      });
    });
  },
};
