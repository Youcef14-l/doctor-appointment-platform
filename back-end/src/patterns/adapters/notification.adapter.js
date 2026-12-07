/**
 * Adapter Pattern — External Notification Channel Contract.
 *
 * Isolates business and notification observer logic from concrete third-party
 * providers (SMTP, SendGrid, Resend, Twilio, etc.). Any concrete adapter
 * implements `send(payload)` with identical semantics (Liskov Substitution).
 */
export class NotificationChannelAdapter {
  /**
   * @param {Object} _payload
   * @param {string} _payload.to
   * @param {string} _payload.subject
   * @param {string} _payload.body
   * @param {Object} [_payload.metadata]
   * @returns {Promise<{ delivered: boolean, provider: string, channel: string }>}
   */
  async send(_payload) {
    throw new Error("NotificationChannelAdapter.send() must be implemented by subclasses");
  }
}
