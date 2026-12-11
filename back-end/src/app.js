import path from "node:path";
import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { verifyDatabaseConnection } from "./config/database.js";
import { securityHeaders } from "./middleware/securityHeaders.js";
import { createRateLimiter } from "./middleware/rateLimiter.js";
import { notFoundHandler } from "./middleware/notFoundHandler.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { sendSuccess } from "./shared/utils/response.js";

// Initialize notification observers on app bootstrap
import "./modules/notifications/notifications.service.js";

import authRoutes from "./modules/auth/auth.routes.js";
import specialtiesRoutes from "./modules/specialties/specialties.routes.js";
import doctorsRoutes from "./modules/doctors/doctors.routes.js";
import cabinetsRoutes from "./modules/cabinets/cabinets.routes.js";
import availabilityRoutes from "./modules/availability/availability.routes.js";
import appointmentsRoutes from "./modules/appointments/appointments.routes.js";
import consultationsRoutes from "./modules/consultations/consultations.routes.js";
import evaluationsRoutes from "./modules/evaluations/evaluations.routes.js";
import subscriptionsRoutes from "./modules/subscriptions/subscriptions.routes.js";
import paymentsRoutes from "./modules/payments/payments.routes.js";
import notificationsRoutes from "./modules/notifications/notifications.routes.js";
import administrationRoutes from "./modules/administration/administration.routes.js";
import favoritesRoutes from "./modules/favorites/favorites.routes.js";

export function createApp() {
  const app = express();

  const allowedOrigins = env.CORS_ORIGIN.split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(securityHeaders);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin) || env.NODE_ENV === "test") {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(
    "/api/uploads",
    (_req, res, next) => {
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      next();
    },
    express.static(path.resolve(process.cwd(), env.UPLOAD_DIR || "uploads")),
  );
  app.use(
    "/api",
    createRateLimiter({
      windowMs: 15 * 60 * 1000,
      max: 500,
    }),
  );

  app.get("/api/health", async (_req, res) => {
    await verifyDatabaseConnection();
    return sendSuccess(res, {
      message: "MaSanté API is healthy",
      data: {
        status: "ok",
        timezone: env.APP_TIMEZONE,
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/specialties", specialtiesRoutes);
  app.use("/api/doctors", doctorsRoutes);
  app.use("/api/cabinets", cabinetsRoutes);
  app.use("/api/availability", availabilityRoutes);
  app.use("/api/appointments", appointmentsRoutes);
  app.use("/api/consultations", consultationsRoutes);
  app.use("/api/evaluations", evaluationsRoutes);
  app.use("/api/subscriptions", subscriptionsRoutes);
  app.use("/api/payments", paymentsRoutes);
  app.use("/api/notifications", notificationsRoutes);
  app.use("/api/admin", administrationRoutes);
  app.use("/api/favorites", favoritesRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
