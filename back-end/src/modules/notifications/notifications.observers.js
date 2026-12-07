/**
 * Observer Pattern — Lightweight in-process Domain Event Bus.
 *
 * Services publish domain events after committing state changes without
 * knowing which notification observers or delivery channels react to them.
 */
export class DomainEventBus {
  constructor() {
    this.observers = new Map();
    this.processedDedupeKeys = new Set();
  }

  /**
   * Registers an observer callback for a specific domain event.
   *
   * @param {string} eventName
   * @param {Function} observer
   * @returns {Function} unsubscribe callback
   */
  subscribe(eventName, observer) {
    if (!this.observers.has(eventName)) {
      this.observers.set(eventName, new Set());
    }
    this.observers.get(eventName).add(observer);
    return () => {
      this.observers.get(eventName)?.delete(observer);
    };
  }

  /**
   * Publishes an event to all registered observers.
   * Supports an optional `dedupeKey` to prevent duplicate notifications.
   *
   * @param {string} eventName
   * @param {Object} payload
   * @param {string} [dedupeKey]
   */
  async publish(eventName, payload, dedupeKey) {
    if (dedupeKey) {
      if (this.processedDedupeKeys.has(dedupeKey)) return;
      this.processedDedupeKeys.add(dedupeKey);
      if (this.processedDedupeKeys.size > 2000) {
        this.processedDedupeKeys.clear();
      }
    }

    const listeners = this.observers.get(eventName);
    if (!listeners || listeners.size === 0) return;

    await Promise.allSettled(
      Array.from(listeners).map((fn) => Promise.resolve(fn(eventName, payload))),
    );
  }
}

export const domainEventBus = new DomainEventBus();
