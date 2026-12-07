import { subscriptionsService } from "./subscriptions.service.js";
import { sendSuccess } from "../../shared/utils/response.js";

export const subscriptionsController = {
  async listPlans(req, res) {
    const includeInactive = req.query.includeInactive === "true";
    const data = await subscriptionsService.listPlans({ includeInactive });
    return sendSuccess(res, {
      message: "Subscription plans retrieved",
      data,
    });
  },

  async createPlan(req, res) {
    const data = await subscriptionsService.createPlan(req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: "Subscription plan created",
      data,
    });
  },

  async updatePlan(req, res) {
    const data = await subscriptionsService.updatePlan(
      req.validated.params.id,
      req.body,
    );
    return sendSuccess(res, {
      message: "Subscription plan updated",
      data,
    });
  },

  async getMe(req, res) {
    const data = await subscriptionsService.getMySubscriptions(req.user.id);
    return sendSuccess(res, {
      message: "Subscriptions retrieved",
      data,
    });
  },

  async subscribe(req, res) {
    const data = await subscriptionsService.subscribeToPlan(req.user, req.body.planId);
    return sendSuccess(res, {
      statusCode: 201,
      message: "Subscription created",
      data,
    });
  },

  async cancel(req, res) {
    const data = await subscriptionsService.cancelMySubscription(
      req.user.id,
      req.validated.params.id,
    );
    return sendSuccess(res, {
      message: "Subscription cancelled",
      data,
    });
  },
};
