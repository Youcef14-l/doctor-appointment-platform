import { paymentsService } from "./payments.service.js";
import { sendSuccess } from "../../shared/utils/response.js";

export const paymentsController = {
  async listMe(req, res) {
    const data = await paymentsService.listMyPayments(req.user.id);
    return sendSuccess(res, {
      message: "Payments retrieved",
      data,
    });
  },

  async process(req, res) {
    const data = await paymentsService.processSubscriptionPayment(req.user.id, req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: data.providerMessage,
      data,
    });
  },

  async verify(req, res) {
    const data = await paymentsService.verifyPaymentByAdmin(
      req.validated.params.id,
      req.body,
    );
    return sendSuccess(res, {
      message: "Payment verification processed",
      data,
    });
  },
};
