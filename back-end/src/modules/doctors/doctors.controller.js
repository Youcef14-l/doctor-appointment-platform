import { doctorsService } from "./doctors.service.js";
import { availabilityService } from "../availability/availability.service.js";
import { parsePagination } from "../../shared/utils/pagination.js";
import { sendSuccess } from "../../shared/utils/response.js";

export const doctorsController = {
  async search(req, res) {
    const query = req.validated.query;
    const pagination = parsePagination(query, 20, 100);
    const { items, meta } = await doctorsService.searchDoctors(query, pagination);
    return sendSuccess(res, {
      message: "Doctors retrieved",
      data: items,
      meta,
    });
  },

  async cities(_req, res) {
    const data = await doctorsService.listCities();
    return sendSuccess(res, {
      message: "Cities retrieved",
      data,
    });
  },

  async getById(req, res) {
    const data = await doctorsService.getDoctorProfile(req.validated.params.id);
    return sendSuccess(res, {
      message: "Doctor profile retrieved",
      data,
    });
  },

  async getAvailableSlots(req, res) {
    const data = await availabilityService.getDoctorSlots(
      req.validated.params.id,
      req.validated.query.date,
    );
    return sendSuccess(res, {
      message: "Available slots retrieved",
      data,
    });
  },

  async listMyPatients(req, res) {
    const data = await doctorsService.listMyPatients(req.user.id);
    return sendSuccess(res, {
      message: "Doctor patients retrieved",
      data,
    });
  },

  async uploadProfileImage(req, res) {
    const data = await doctorsService.uploadProfileImage(req.user.id, req.file);
    return sendSuccess(res, {
      message: "Profile image uploaded",
      data,
    });
  },

  async deleteProfileImage(req, res) {
    const data = await doctorsService.deleteProfileImage(req.user.id);
    return sendSuccess(res, {
      message: "Profile image removed",
      data,
    });
  },
};
