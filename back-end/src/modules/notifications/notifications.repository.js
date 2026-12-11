import { prisma } from "../../config/database.js";

export const notificationsRepository = {
  create({ userId, event, title, message, metadata }) {
    return prisma.notification.create({
      data: {
        userId,
        event,
        title,
        message,
        metadata: metadata ?? undefined,
      },
    });
  },

  findByUserId(userId, limit = 50) {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  },

  async markAsRead(userId, notificationId) {
    const existing = await prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });
    if (!existing) return null;
    if (existing.read) return existing;
    return prisma.notification.update({
      where: { id: notificationId },
      data: { read: true },
    });
  },

  async markAllAsRead(userId) {
    const result = await prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
    return result.count;
  },
};
