import { authService } from "./auth.service.js";
import { sendSuccess } from "../../shared/utils/response.js";
import { ROLES } from "../../shared/constants/enums.js";

export const authController = {
  async registerPatient(req, res) {
    const result = await authService.registerPatient(req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: "Patient account created successfully",
      data: result,
    });
  },

  async registerDoctor(req, res) {
    const result = await authService.registerDoctor(req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: "Doctor account created and pending administrator verification",
      data: result,
    });
  },

  async registerUnified(req, res) {
    const { role, ...payload } = req.body;
    const result =
      role === ROLES.DOCTOR
        ? await authService.registerDoctor(payload)
        : await authService.registerPatient(payload);

    return sendSuccess(res, {
      statusCode: 201,
      message:
        role === ROLES.DOCTOR
          ? "Doctor account created and pending administrator verification"
          : "Patient account created successfully",
      data: result,
    });
  },

  async login(req, res) {
    const result = await authService.login(req.body);
    return sendSuccess(res, {
      statusCode: 200,
      message: "Login successful",
      data: result,
    });
  },

  async logout(req, res) {
    const result = authService.logout(req.authToken, req.authPayload);
    return sendSuccess(res, {
      statusCode: 200,
      message: "Logged out successfully",
      data: result,
    });
  },

  async getMe(req, res) {
    const profile = await authService.getProfile(req.user.id);
    return sendSuccess(res, {
      statusCode: 200,
      message: "Profile retrieved",
      data: profile,
    });
  },

  async updateMe(req, res) {
    const updated = await authService.updateProfile(req.user.id, req.user.role, req.body);
    return sendSuccess(res, {
      statusCode: 200,
      message: "Profile updated successfully",
      data: updated,
    });
  },

  async changePassword(req, res) {
    await authService.changePassword(req.user.id, req.body);
    return sendSuccess(res, {
      statusCode: 200,
      message: "Password updated successfully",
      data: null,
    });
  },
};
