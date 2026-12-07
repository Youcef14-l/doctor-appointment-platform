import { evaluationsService } from "./evaluations.service.js";
import { sendSuccess } from "../../shared/utils/response.js";

export const evaluationsController = {
  async highlights(_req, res) {
    const data = await evaluationsService.getHighlights();
    return sendSuccess(res, {
      message: "Featured evaluations retrieved",
      data,
    });
  },

  async listByDoctor(req, res) {
    const data = await evaluationsService.getDoctorEvaluations(
      req.validated.params.doctorId,
    );
    return sendSuccess(res, {
      message: "Doctor evaluations retrieved",
      data,
    });
  },

  async listMe(req, res) {
    const data = await evaluationsService.listMyEvaluations(req.user);
    return sendSuccess(res, {
      message: "Evaluations retrieved",
      data,
    });
  },

  async create(req, res) {
    const data = await evaluationsService.submitEvaluation(req.user.id, req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: "Evaluation submitted successfully",
      data,
    });
  },

  async update(req, res) {
    const data = await evaluationsService.updateEvaluation(
      req.user.id,
      req.validated.params.id,
      req.body,
    );
    return sendSuccess(res, {
      message: "Evaluation updated successfully",
      data,
    });
  },

  async remove(req, res) {
    await evaluationsService.deleteEvaluation(req.user, req.validated.params.id);
    return sendSuccess(res, {
      message: "Evaluation deleted successfully",
      data: null,
    });
  },
};
