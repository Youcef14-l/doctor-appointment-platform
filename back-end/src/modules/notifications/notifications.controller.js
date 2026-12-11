import { notificationService } from "./notifications.service.js";
import { sendSuccess } from "../../shared/utils/response.js";

export const notificationsController = {
  async listMe(req, res) {
    const items = await notificationService.getUserNotifications(req.user.id);
    return sendSuccess(res, {
      message: "Notifications retrieved",
      data: items,
    });
  },

  async markRead(req, res) {
    const updated = await notificationService.markAsRead(
      req.user.id,
      req.validated.params.id,
    );
    return sendSuccess(res, {
      message: "Notification marked as read",
      data: updated,
    });
  },

  async markAllRead(req, res) {
    const count = await notificationService.markAllAsRead(req.user.id);
    return sendSuccess(res, {
      message: "All notifications marked as read",
      data: { updatedCount: count },
    });
  },
};
