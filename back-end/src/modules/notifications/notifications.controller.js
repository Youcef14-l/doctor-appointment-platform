import { notificationService } from "./notifications.service.js";
import { sendSuccess } from "../../shared/utils/response.js";

export const notificationsController = {
  async listMe(req, res) {
    const items = notificationService.getUserNotifications(req.user.id);
    return sendSuccess(res, {
      message: "Notifications retrieved",
      data: items,
    });
  },

  async markRead(req, res) {
    const updated = notificationService.markAsRead(req.user.id, req.params.id);
    return sendSuccess(res, {
      message: "Notification marked as read",
      data: updated,
    });
  },

  async markAllRead(req, res) {
    const count = notificationService.markAllAsRead(req.user.id);
    return sendSuccess(res, {
      message: "All notifications marked as read",
      data: { updatedCount: count },
    });
  },
};
