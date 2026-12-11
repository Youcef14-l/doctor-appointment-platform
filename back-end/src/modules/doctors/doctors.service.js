import { doctorsRepository } from "./doctors.repository.js";
import { NotFoundError } from "../../shared/errors/AppError.js";
import { ACCOUNT_STATUSES } from "../../shared/constants/enums.js";
import { formatDbTime } from "../../shared/utils/timezone.js";
import { buildPaginationMeta } from "../../shared/utils/pagination.js";
import { createImageStorageAdapter } from "../../patterns/adapters/imageStorage.adapter.js";
import {
  buildDoctorProfileImagePath,
  validateProfileImageFile,
} from "../../shared/utils/imageUpload.js";

function formatDoctorCard(doc, ratingStats) {
  const stats = ratingStats?.get(doc.userId) || { averageRating: 0, reviewCount: 0 };
  return {
    id: doc.userId,
    firstName: doc.user.firstName,
    lastName: doc.user.lastName,
    status: doc.user.status,
    licenseNumber: doc.licenseNumber,
    biography: doc.biography,
    profileImageUrl: doc.profileImageUrl || null,
    consultationFee: Number(doc.consultationFee),
    consultationDuration: doc.consultationDuration,
    verifiedAt: doc.verifiedAt,
    specialty: doc.specialty,
    cabinet: doc.cabinet
      ? {
          ...doc.cabinet,
          latitude: doc.cabinet.latitude !== null ? Number(doc.cabinet.latitude) : null,
          longitude: doc.cabinet.longitude !== null ? Number(doc.cabinet.longitude) : null,
        }
      : null,
    weeklySchedules: (doc.weeklySchedules || []).map((s) => ({
      id: s.id,
      dayOfWeek: s.dayOfWeek,
      startTime: formatDbTime(s.startTime),
      endTime: formatDbTime(s.endTime),
      isActive: s.isActive,
    })),
    averageRating: stats.averageRating,
    reviewCount: stats.reviewCount,
  };
}

export function createDoctorsService(
  repo = doctorsRepository,
  imageStorage = createImageStorageAdapter(),
) {
  return {
    async searchDoctors(query, pagination) {
      const doctors = await repo.searchActiveDoctors(query);
      const ratingStats = await repo.findRatingsByDoctorIds(doctors.map((d) => d.userId));

      let enriched = doctors.map((d) => formatDoctorCard(d, ratingStats));

      if (query.minRating !== undefined) {
        enriched = enriched.filter((d) => d.averageRating >= query.minRating);
      }

      enriched.sort((a, b) => {
        if (query.sort === "fee_asc") return a.consultationFee - b.consultationFee;
        if (query.sort === "fee_desc") return b.consultationFee - a.consultationFee;
        if (query.sort === "name") return a.lastName.localeCompare(b.lastName);
        if (b.averageRating !== a.averageRating) return b.averageRating - a.averageRating;
        return b.reviewCount - a.reviewCount;
      });

      const total = enriched.length;
      const items = enriched.slice(pagination.skip, pagination.skip + pagination.take);

      return {
        items,
        meta: buildPaginationMeta(total, pagination.page, pagination.limit),
      };
    },

    async getDoctorProfile(doctorId) {
      const doctor = await repo.findPublicDoctorById(doctorId);
      if (!doctor || doctor.user.status !== ACCOUNT_STATUSES.ACTIVE) {
        throw new NotFoundError("Doctor not found.");
      }

      const [ratingStats, rawEvaluations] = await Promise.all([
        repo.findRatingsByDoctorIds([doctorId]),
        repo.findDoctorEvaluations(doctorId),
      ]);

      const formatted = formatDoctorCard(doctor, ratingStats);
      const evaluations = rawEvaluations.map((ev) => {
        const pUser = ev.appointment?.patient?.user;
        const authorName = pUser
          ? `${pUser.firstName} ${pUser.lastName?.charAt(0) || ""}.`
          : "Patient";
        return {
          id: ev.id,
          rating: ev.rating,
          comment: ev.comment,
          evaluatedAt: ev.evaluatedAt,
          authorName,
        };
      });

      return {
        ...formatted,
        evaluations,
      };
    },

    async listCities() {
      return repo.findActiveCities();
    },

    async listMyPatients(doctorId) {
      return repo.findPatientsForDoctor(doctorId);
    },

    async uploadProfileImage(doctorId, file) {
      const validated = validateProfileImageFile(file);
      const existing = await repo.findDoctorImageByUserId(doctorId);
      if (!existing) {
        throw new NotFoundError("Doctor profile not found.");
      }

      const objectPath = buildDoctorProfileImagePath(doctorId, validated.ext);
      const uploaded = await imageStorage.upload({
        objectPath,
        buffer: validated.buffer,
        contentType: validated.contentType,
      });

      let updated;
      try {
        updated = await repo.updateDoctorProfileImage(doctorId, {
          profileImageUrl: uploaded.url,
          profileImagePath: uploaded.path,
        });
      } catch (dbErr) {
        // Roll back newly uploaded object if database update fails
        await imageStorage.remove(uploaded.path).catch(() => {});
        throw dbErr;
      }

      if (existing.profileImagePath && existing.profileImagePath !== uploaded.path) {
        await imageStorage.remove(existing.profileImagePath).catch(() => {});
      }

      return {
        profileImageUrl: updated.profileImageUrl,
      };
    },

    async deleteProfileImage(doctorId) {
      const existing = await repo.findDoctorImageByUserId(doctorId);
      if (!existing) {
        throw new NotFoundError("Doctor profile not found.");
      }

      await repo.updateDoctorProfileImage(doctorId, {
        profileImageUrl: null,
        profileImagePath: null,
      });

      if (existing.profileImagePath) {
        await imageStorage.remove(existing.profileImagePath).catch(() => {});
      }

      return {
        profileImageUrl: null,
      };
    },
  };
}

export const doctorsService = createDoctorsService();
