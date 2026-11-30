# ADR-004: Use in-process domain events for audit and driver statistics

**Status:** Accepted (implemented in `backend/src/shared/eventBus.js`, `modules/audit`, `modules/trips/driverCancellationStats.js`)

## Context
After Milestone 3 two new needs appeared. Moderators want to know how often a driver cancels trips, and the team wants an audit trail of reservations. If `ReservationService` and `TripService` wrote these records themselves, every new consumer would change the booking code, and a failure in the audit or statistics code could make a valid booking fail. Two branches also introduced two different event buses with different event shapes, which broke the application start (`app.js` declared `eventBus` twice) and had to be merged.

## Decision
Publish a domain event after a business operation has succeeded: `ReservationCreated` (after the `reserve_seat` RPC) and `TripCancelled` (after the trip update). A single in-process `EventBus` (`shared/eventBus.js`) delivers events to subscribers. Rules:
1. An event is published only after the database operation succeeded.
2. Every event carries a unique `eventId`; consumers remember processed ids and ignore a repeated delivery (idempotent).
3. A failing consumer is caught and logged as `event_consumer_failed`; the business operation still succeeds.
4. There is one bus implementation; `shared/events/eventBus.js` only re-exports it.

## Reasons
- Booking code stays small and does not know who reacts to a reservation.
- New consumers (notifications, rating) can be added by subscribing, without editing the services.
- Isolation and idempotency protect the main flow from secondary failures and duplicates.

## Alternative considered
1. Call audit and statistics directly from the services: simplest, but couples modules and lets a secondary failure break a booking.
2. Message broker (RabbitMQ, Kafka) or database outbox: durable and retryable, but too much infrastructure for a one-process prototype.

## Consequences
**Positive:** low coupling, easy to test (`audit/consumer.test.js`, `driverCancellationStats.test.js`: duplicate event counted once, failed cancellation publishes nothing).

**Negative:** events live in memory: if the process stops between the database commit and the publish, the event is lost, and there is no retry. Audit records and statistics are in memory too and are lost on restart. A durable outbox table is the planned next step. Two event shapes (`eventType` and `type`) are still accepted by the bus for compatibility.
