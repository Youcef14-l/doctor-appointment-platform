import { NotificationChannelAdapter } from "./notification.adapter.js";
import { env } from "../../config/env.js";

/**
 * Development Email Adapter.
 * Replaces a live SMTP/API provider until SMTP credentials are configured.
 */
export class ConsoleEmailAdapter extends NotificationChannelAdapter {
  async send({ to, subject, body, metadata = {} }) {
    if (env.NODE_ENV === "development") {
      console.info(`[EmailAdapter:dev] to=${to} subject="${subject}"`, {
        event: metadata.event,
        preview: body.slice(0, 120),
      });
    }
    return {
      delivered: true,
      provider: "console-email-dev",
      channel: "EMAIL",
    };
  }
}
