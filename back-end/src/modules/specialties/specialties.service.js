import { specialtiesRepository } from "./specialties.repository.js";
import { ConflictError, NotFoundError } from "../../shared/errors/AppError.js";

export function createSpecialtiesService(repo = specialtiesRepository) {
  return {
    async list({ includeInactive = false } = {}) {
      const rows = await repo.findAll({ activeOnly: !includeInactive });
      return rows.map((s) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        isActive: s.isActive,
        doctorCount: s._count?.doctors ?? 0,
      }));
    },

    async create(dto) {
      const existing = await repo.findByName(dto.name);
      if (existing) {
        throw new ConflictError("A specialty with this name already exists.");
      }
      return repo.create(dto);
    },

    async update(id, dto) {
      const existing = await repo.findById(id);
      if (!existing) {
        throw new NotFoundError("Specialty not found.");
      }
      if (dto.name && dto.name.toLowerCase() !== existing.name.toLowerCase()) {
        const duplicate = await repo.findByName(dto.name);
        if (duplicate) {
          throw new ConflictError("Another specialty with this name already exists.");
        }
      }
      return repo.update(id, dto);
    },

    async remove(id) {
      const existing = await repo.findById(id);
      if (!existing) {
        throw new NotFoundError("Specialty not found.");
      }
      if ((existing._count?.doctors ?? 0) > 0) {
        // DB uses onDelete: Restrict on Doctor.specialtyId; preserve integrity by deactivating or rejecting
        throw new ConflictError(
          "Cannot delete a specialty assigned to doctors. Deactivate it instead.",
        );
      }
      return repo.delete(id);
    },
  };
}

export const specialtiesService = createSpecialtiesService();
