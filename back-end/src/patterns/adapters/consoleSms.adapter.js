import { NotificationChannelAdapter } from "./notification.adapter.js";
import { env } from "../../config/env.js";

/**
 * Development SMS Adapter.
 * Abstracts SMS gateway specifics behind the shared NotificationChannelAdapter contract.
 */
export class ConsoleSmsAdapter extends NotificationChannelAdapter {
  async send({ to, body, metadata = {} }) {
    if (env.NODE_ENV === "development") {
      console.info(`[SmsAdapter:dev] to=${to}`, {
        event: metadata.event,
        preview: body.slice(0, 120),
      });
    }
    return {
      delivered: true,
      provider: "console-sms-dev",
      channel: "SMS",
    };
  }
}
