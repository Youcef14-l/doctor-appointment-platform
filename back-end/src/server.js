import { env } from "./config/env.js";
import { disconnectDatabase, verifyDatabaseConnection } from "./config/database.js";
import { createApp } from "./app.js";

const app = createApp();

async function startServer() {
  try {
    await verifyDatabaseConnection();
    const server = app.listen(env.PORT, () => {
      console.info(
        `[MaSanté API] Running on http://localhost:${env.PORT} (${env.NODE_ENV})`,
      );
    });

    const shutdown = async (signal) => {
      console.info(`[MaSanté API] Received ${signal}, shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (err) {
    console.error("[MaSanté API] Failed to start:", err?.message || err);
    await disconnectDatabase();
    process.exit(1);
  }
}

startServer();
