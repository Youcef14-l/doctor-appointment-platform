/**
 * Strategy Pattern — Payment Processing Contract.
 *
 * Allows swapping or adding payment providers (e.g., CIB, EDAHABIA, Stripe,
 * offline cash/bank verification, or development mock) without modifying the
 * subscription or payment orchestration services (Open/Closed Principle).
 */
export class PaymentStrategy {
  /**
   * @param {Object} _context
   * @param {Object} _context.payment
   * @param {Object} _context.subscription
   * @param {Object} [_context.options]
   * @returns {Promise<{ status: string, transactionReference: string|null, paidAt: Date|null, isSimulated: boolean, message: string }>}
   */
  async execute(_context) {
    throw new Error("PaymentStrategy.execute() must be implemented by subclasses");
  }
}
