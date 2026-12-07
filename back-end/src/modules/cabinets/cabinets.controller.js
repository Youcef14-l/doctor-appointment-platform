import { cabinetsService } from "./cabinets.service.js";
import { sendSuccess } from "../../shared/utils/response.js";

export const cabinetsController = {
  async getMe(req, res) {
    const cabinet = await cabinetsService.getMyCabinet(req.user.id);
    return sendSuccess(res, {
      message: "Cabinet retrieved",
      data: cabinet,
    });
  },

  async upsertMe(req, res) {
    const cabinet = await cabinetsService.upsertMyCabinet(req.user.id, req.body);
    return sendSuccess(res, {
      message: "Cabinet saved successfully",
      data: cabinet,
    });
  },

  async deleteMe(req, res) {
    await cabinetsService.deleteMyCabinet(req.user.id);
    return sendSuccess(res, {
      message: "Cabinet removed successfully",
      data: null,
    });
  },
};
