import { administrationService } from "./administration.service.js";
import { ROLES } from "../../shared/constants/enums.js";
import { parsePagination } from "../../shared/utils/pagination.js";
import { sendSuccess } from "../../shared/utils/response.js";

export const administrationController = {
  async dashboard(_req, res) {
    const data = await administrationService.getDashboardStats();
    return sendSuccess(res, {
      message: "Platform statistics retrieved",
      data,
    });
  },

  async listUsers(req, res) {
    const query = req.validated.query;
    const pagination = parsePagination(query, 20, 100);
    const { items, meta } = await administrationService.listUsers(query, pagination);
    return sendSuccess(res, {
      message: "Users retrieved",
      data: items,
      meta,
    });
  },

  async listDoctors(req, res) {
    const query = { ...req.validated.query, role: ROLES.DOCTOR };
    const pagination = parsePagination(query, 20, 100);
    const { items, meta } = await administrationService.listUsers(query, pagination);
    return sendSuccess(res, {
      message: "Doctors retrieved",
      data: items,
      meta,
    });
  },

  async listPatients(req, res) {
    const query = { ...req.validated.query, role: ROLES.PATIENT };
    const pagination = parsePagination(query, 20, 100);
    const { items, meta } = await administrationService.listUsers(query, pagination);
    return sendSuccess(res, {
      message: "Patients retrieved",
      data: items,
      meta,
    });
  },

  async updateDoctorStatus(req, res) {
    const data = await administrationService.updateDoctorStatus(
      req.validated.params.id,
      req.body.status,
      req.user.id,
    );
    return sendSuccess(res, {
      message: "Doctor account status updated",
      data,
    });
  },

  async updateUserStatus(req, res) {
    const data = await administrationService.updateUserStatus(
      req.validated.params.id,
      req.body.status,
      req.user.id,
    );
    return sendSuccess(res, {
      message: "User account status updated",
      data,
    });
  },

  async listAppointments(req, res) {
    const query = req.validated.query;
    const pagination = parsePagination(query, 20, 100);
    const { items, meta } = await administrationService.listAppointments(query, pagination);
    return sendSuccess(res, {
      message: "Platform appointments retrieved",
      data: items,
      meta,
    });
  },

  async listSubscriptions(req, res) {
    const pagination = parsePagination(req.query, 20, 100);
    const { items, meta } = await administrationService.listSubscriptions(pagination);
    return sendSuccess(res, {
      message: "Platform subscriptions retrieved",
      data: items,
      meta,
    });
  },

  async listPayments(req, res) {
    const pagination = parsePagination(req.query, 20, 100);
    const { items, meta } = await administrationService.listPayments(pagination);
    return sendSuccess(res, {
      message: "Platform payments retrieved",
      data: items,
      meta,
    });
  },
};
