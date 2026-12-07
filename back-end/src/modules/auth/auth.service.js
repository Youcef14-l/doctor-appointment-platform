import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { authRepository } from "./auth.repository.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../../shared/errors/AppError.js";
import { ACCOUNT_STATUSES, ROLES } from "../../shared/constants/enums.js";
import { revokeToken } from "../../shared/utils/tokenBlacklist.js";

const BCRYPT_ROUNDS = 10;

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash: _removed, ...safe } = user;
  if (safe.doctor) {
    safe.doctor = {
      ...safe.doctor,
      consultationFee: Number(safe.doctor.consultationFee),
    };
  }
  return safe;
}

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN },
  );
}

/**
 * Auth service factory supporting dependency injection for unit testing.
 */
export function createAuthService(repo = authRepository) {
  return {
    async registerPatient(dto) {
      const existing = await repo.findByEmail(dto.email);
      if (existing) {
        throw new ConflictError("An account with this email already exists.");
      }

      const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
      const user = await repo.createPatientUser({
        ...dto,
        passwordHash,
      });

      const token = signAccessToken(user);
      return { user: sanitizeUser(user), token };
    },

    async registerDoctor(dto) {
      const existing = await repo.findByEmail(dto.email);
      if (existing) {
        throw new ConflictError("An account with this email already exists.");
      }

      const specialty = await repo.findSpecialtyByIdOrName({
        specialtyId: dto.specialtyId,
        specialtyName: dto.specialtyName,
      });
      if (!specialty || !specialty.isActive) {
        throw new BadRequestError("Selected medical specialty is invalid or inactive.");
      }

      const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
      const user = await repo.createDoctorUser({
        ...dto,
        specialtyId: specialty.id,
        passwordHash,
      });

      const token = signAccessToken(user);
      return { user: sanitizeUser(user), token };
    },

    async login({ email, password }) {
      const user = await repo.findByEmail(email);
      if (!user) {
        throw new UnauthorizedError("Invalid email or password.");
      }

      const passwordMatches = await bcrypt.compare(password, user.passwordHash);
      if (!passwordMatches) {
        throw new UnauthorizedError("Invalid email or password.");
      }

      if (
        user.status === ACCOUNT_STATUSES.SUSPENDED ||
        user.status === ACCOUNT_STATUSES.REJECTED
      ) {
        throw new ForbiddenError(
          "Your account has been suspended or rejected.",
          "ACCOUNT_DISABLED",
        );
      }

      const token = signAccessToken(user);
      return { user: sanitizeUser(user), token };
    },

    logout(token, payload) {
      revokeToken(token, payload?.exp);
      return { loggedOut: true };
    },

    async getProfile(userId) {
      const user = await repo.findProfileById(userId);
      if (!user) {
        throw new NotFoundError("User profile not found.");
      }
      return sanitizeUser(user);
    },

    async updateProfile(userId, role, dto) {
      const userData = {};
      if (dto.firstName !== undefined) userData.firstName = dto.firstName;
      if (dto.lastName !== undefined) userData.lastName = dto.lastName;
      if (dto.phone !== undefined) userData.phone = dto.phone;

      const profileData = {};
      if (role === ROLES.PATIENT) {
        if (dto.dateOfBirth !== undefined) {
          profileData.dateOfBirth = dto.dateOfBirth ? new Date(dto.dateOfBirth) : null;
        }
        if (dto.address !== undefined) profileData.address = dto.address;
        if (dto.gender !== undefined) profileData.gender = dto.gender;
      } else if (role === ROLES.DOCTOR) {
        if (dto.biography !== undefined) profileData.biography = dto.biography;
        if (dto.consultationFee !== undefined) profileData.consultationFee = dto.consultationFee;
        if (dto.consultationDuration !== undefined) {
          profileData.consultationDuration = dto.consultationDuration;
        }
        if (dto.specialtyId !== undefined) {
          const specialty = await repo.findSpecialtyByIdOrName({
            specialtyId: dto.specialtyId,
          });
          if (!specialty || !specialty.isActive) {
            throw new BadRequestError("Selected specialty is invalid or inactive.");
          }
          profileData.specialtyId = specialty.id;
        }
      }

      const updated = await repo.updateUserAndProfile(userId, role, userData, profileData);
      return sanitizeUser(updated);
    },

    async changePassword(userId, { currentPassword, newPassword }) {
      const record = await repo.findUserPasswordHash(userId);
      if (!record) {
        throw new NotFoundError("User not found.");
      }

      const valid = await bcrypt.compare(currentPassword, record.passwordHash);
      if (!valid) {
        throw new UnauthorizedError("Current password is incorrect.");
      }

      if (currentPassword === newPassword) {
        throw new BadRequestError("New password must differ from the current password.");
      }

      const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
      await repo.updatePasswordHash(userId, newHash);
      return { updated: true };
    },
  };
}

export const authService = createAuthService();
