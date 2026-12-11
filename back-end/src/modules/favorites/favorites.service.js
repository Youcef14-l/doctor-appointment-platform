import { favoritesRepository } from "./favorites.repository.js";
import { doctorsRepository } from "../doctors/doctors.repository.js";
import { NotFoundError } from "../../shared/errors/AppError.js";
import { ACCOUNT_STATUSES } from "../../shared/constants/enums.js";
import { formatDbTime } from "../../shared/utils/timezone.js";

export function createFavoritesService(
  repo = favoritesRepository,
  doctorsRepo = doctorsRepository,
) {
  return {
    async listMyFavorites(patientId) {
      const rows = await repo.findByPatientId(patientId);
      const doctorIds = rows.map((r) => r.doctorId);
      const ratingStats = await doctorsRepo.findRatingsByDoctorIds(doctorIds);

      return rows.map((row) => {
        const doc = row.doctor;
        const stats = ratingStats?.get(doc.userId) || {
          averageRating: 0,
          reviewCount: 0,
        };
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
                latitude:
                  doc.cabinet.latitude !== null ? Number(doc.cabinet.latitude) : null,
                longitude:
                  doc.cabinet.longitude !== null ? Number(doc.cabinet.longitude) : null,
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
          favoritedAt: row.createdAt,
        };
      });
    },

    async addFavorite(patientId, doctorId) {
      const doctor = await repo.findActiveDoctorById(doctorId);
      if (!doctor || doctor.user?.status !== ACCOUNT_STATUSES.ACTIVE) {
        throw new NotFoundError("Doctor not found.");
      }
      await repo.upsert(patientId, doctorId);
      return { doctorId, favorited: true };
    },

    async removeFavorite(patientId, doctorId) {
      await repo.remove(patientId, doctorId);
      return { doctorId, favorited: false };
    },
  };
}

export const favoritesService = createFavoritesService();
