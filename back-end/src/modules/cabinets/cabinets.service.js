import { cabinetsRepository } from "./cabinets.repository.js";
import { ConflictError, NotFoundError } from "../../shared/errors/AppError.js";

function formatCabinet(c) {
  if (!c) return null;
  return {
    ...c,
    latitude: c.latitude !== null ? Number(c.latitude) : null,
    longitude: c.longitude !== null ? Number(c.longitude) : null,
  };
}

export function createCabinetsService(repo = cabinetsRepository) {
  return {
    async getMyCabinet(doctorId) {
      const cabinet = await repo.findByDoctorId(doctorId);
      return formatCabinet(cabinet);
    },

    async upsertMyCabinet(doctorId, dto) {
      const cabinet = await repo.upsertForDoctor(doctorId, dto);
      return formatCabinet(cabinet);
    },

    async deleteMyCabinet(doctorId) {
      const existing = await repo.findByDoctorId(doctorId);
      if (!existing) {
        throw new NotFoundError("Cabinet not found.");
      }

      const activeFuture = await repo.countActiveFutureAppointments(doctorId);
      if (activeFuture > 0) {
        throw new ConflictError(
          "Cannot remove cabinet while active future appointments exist.",
        );
      }

      await repo.deleteByDoctorId(doctorId);
      return { deleted: true };
    },
  };
}

export const cabinetsService = createCabinetsService();
