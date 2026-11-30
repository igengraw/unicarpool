// Minimal in-process event bus (no broker). Consumers are isolated: a failing
// consumer never breaks the business operation that published the event.
// An event is routed by `eventType` (ReservationCreated) or, for older events, by `type` (TripCancelled).
const typeOf = (event) => event.eventType ?? event.type;

export class EventBus {
  #handlers = new Map();

  // Arrow properties keep `this` bound, so `bus.publish` can be passed around as a plain function.
  subscribe = (type, handler) => {
    if (!this.#handlers.has(type)) this.#handlers.set(type, new Set());
    this.#handlers.get(type).add(handler);
    return () => this.#handlers.get(type)?.delete(handler);
  };

  publish = async (event) => {
    const type = typeOf(event);
    for (const handler of [...(this.#handlers.get(type) ?? [])]) {
      try {
        await handler(event);
      } catch (e) {
        console.error(JSON.stringify({
          level: 'error', event: 'event_consumer_failed',
          eventType: type, eventId: event.eventId, message: e.message,
        }));
      }
    }
  };
}

export const createEventBus = () => new EventBus();
export const eventBus = new EventBus();
