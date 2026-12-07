import { specialtiesService } from "./specialties.service.js";
import { sendSuccess } from "../../shared/utils/response.js";

export const specialtiesController = {
  async list(req, res) {
    const includeInactive = req.validated?.query?.includeInactive ?? false;
    const data = await specialtiesService.list({ includeInactive });
    return sendSuccess(res, {
      message: "Specialties retrieved",
      data,
    });
  },

  async create(req, res) {
    const specialty = await specialtiesService.create(req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: "Specialty created",
      data: specialty,
    });
  },

  async update(req, res) {
    const specialty = await specialtiesService.update(req.validated.params.id, req.body);
    return sendSuccess(res, {
      message: "Specialty updated",
      data: specialty,
    });
  },

  async remove(req, res) {
    await specialtiesService.remove(req.validated.params.id);
    return sendSuccess(res, {
      message: "Specialty deleted",
      data: null,
    });
  },
};
