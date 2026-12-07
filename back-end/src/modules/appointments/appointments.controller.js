import { appointmentsService } from "./appointments.service.js";
import { parsePagination } from "../../shared/utils/pagination.js";
import { sendSuccess } from "../../shared/utils/response.js";

export const appointmentsController = {
  async create(req, res) {
    const data = await appointmentsService.bookAppointment(req.user, req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: "Appointment booked successfully",
      data,
    });
  },

  async listMe(req, res) {
    const query = req.validated.query;
    const pagination = parsePagination(query, 20, 100);
    const { items, meta } = await appointmentsService.listMyAppointments(
      req.user,
      query,
      pagination,
    );
    return sendSuccess(res, {
      message: "Appointments retrieved",
      data: items,
      meta,
    });
  },

  async getById(req, res) {
    const data = await appointmentsService.getAppointmentById(
      req.user,
      req.validated.params.id,
    );
    return sendSuccess(res, {
      message: "Appointment retrieved",
      data,
    });
  },

  async reschedule(req, res) {
    const data = await appointmentsService.rescheduleAppointment(
      req.user,
      req.validated.params.id,
      req.body,
    );
    return sendSuccess(res, {
      message: "Appointment rescheduled successfully",
      data,
    });
  },

  async updateStatus(req, res) {
    const data = await appointmentsService.updateAppointmentStatus(
      req.user,
      req.validated.params.id,
      req.body,
    );
    return sendSuccess(res, {
      message: "Appointment status updated successfully",
      data,
    });
  },
};
