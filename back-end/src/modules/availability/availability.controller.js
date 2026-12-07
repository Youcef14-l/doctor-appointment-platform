import { availabilityService } from "./availability.service.js";
import { sendSuccess } from "../../shared/utils/response.js";

export const availabilityController = {
  async getDoctorSlots(req, res) {
    const data = await availabilityService.getDoctorSlots(
      req.validated.params.id,
      req.validated.query.date,
    );
    return sendSuccess(res, {
      message: "Available slots retrieved",
      data,
    });
  },

  async listMySchedules(req, res) {
    const data = await availabilityService.listMySchedules(req.user.id);
    return sendSuccess(res, {
      message: "Weekly schedule retrieved",
      data,
    });
  },

  async addSchedulePeriod(req, res) {
    const data = await availabilityService.addSchedulePeriod(req.user.id, req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: "Schedule period added",
      data,
    });
  },

  async updateSchedulePeriod(req, res) {
    const data = await availabilityService.updateSchedulePeriod(
      req.user.id,
      req.validated.params.id,
      req.body,
    );
    return sendSuccess(res, {
      message: "Schedule period updated",
      data,
    });
  },

  async deleteSchedulePeriod(req, res) {
    await availabilityService.deleteSchedulePeriod(req.user.id, req.validated.params.id);
    return sendSuccess(res, {
      message: "Schedule period removed",
      data: null,
    });
  },

  async replaceWeeklySchedule(req, res) {
    const data = await availabilityService.replaceWeeklySchedule(
      req.user.id,
      req.body.schedules,
    );
    return sendSuccess(res, {
      message: "Weekly schedule updated",
      data,
    });
  },

  async listMyUnavailabilities(req, res) {
    const data = await availabilityService.listMyUnavailabilities(req.user.id);
    return sendSuccess(res, {
      message: "Unavailabilities retrieved",
      data,
    });
  },

  async createUnavailability(req, res) {
    const data = await availabilityService.createUnavailability(req.user.id, req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: "Unavailability created",
      data,
    });
  },

  async deleteUnavailability(req, res) {
    await availabilityService.deleteUnavailability(req.user.id, req.validated.params.id);
    return sendSuccess(res, {
      message: "Unavailability removed",
      data: null,
    });
  },
};
