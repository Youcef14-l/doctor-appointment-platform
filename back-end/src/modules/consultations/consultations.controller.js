import { consultationsService } from "./consultations.service.js";
import { sendSuccess } from "../../shared/utils/response.js";

export const consultationsController = {
  async create(req, res) {
    const data = await consultationsService.recordConsultation(req.user.id, req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: "Consultation recorded successfully",
      data,
    });
  },

  async update(req, res) {
    const data = await consultationsService.updateConsultation(
      req.user.id,
      req.validated.params.id,
      req.body,
    );
    return sendSuccess(res, {
      message: "Consultation updated successfully",
      data,
    });
  },

  async getByAppointment(req, res) {
    const data = await consultationsService.getByAppointmentId(
      req.user,
      req.validated.params.appointmentId,
    );
    return sendSuccess(res, {
      message: "Consultation retrieved",
      data,
    });
  },
};
