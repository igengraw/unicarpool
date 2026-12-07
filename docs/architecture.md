# Architecture

UniCarpool is a **layered modular monolith**: a React web app, one Node.js/Express backend API, a separate notification worker, and Supabase (PostgreSQL + Auth). Style and boundaries are explained in [ADR-001](adr/ADR-001-modular-monolith.md).

## Diagrams
All diagrams describe the code in this repository (sources: SVG next to each PNG).

| Diagram | File |
|---|---|
| Container diagram | [diagrams/container-diagram.png](diagrams/container-diagram.png) |
| Component diagram (booking and cancellation flow in the Backend API) | [diagrams/component-diagram.png](diagrams/component-diagram.png) |
| Deployment diagram | [diagrams/deployment-diagram.png](diagrams/deployment-diagram.png) |
| Facade pattern (Milestone 3, still valid) | [architecture/facade-diagram.png](architecture/facade-diagram.png) |

![Container diagram](diagrams/container-diagram.png)
![Component diagram](diagrams/component-diagram.png)
![Deployment diagram](diagrams/deployment-diagram.png)

## How the main flow works
1. The browser calls `/api/...` with a Supabase JWT (`Authorization: Bearer`).
2. `requireAuth` verifies the token with Supabase Auth and accepts only verified university e-mails.
3. The router calls `TripReservationFacade` (create trip, search, reserve) or a service directly (edit, cancel).
4. Services use `userClient(token)`, so PostgreSQL Row Level Security applies to every query.
5. A seat is reserved by the database function `reserve_seat()` (row lock, check, insert, decrement, notification in one transaction, [ADR-002](adr/ADR-002-atomic-seat-reservation.md)).
6. After success the service publishes `ReservationCreated` or `TripCancelled` on the in-process event bus ([ADR-004](adr/ADR-004-in-process-domain-events.md)). Subscribers write an audit record or update the driver-cancellation statistic.
7. A database trigger queues e-mail notifications; the worker sends them over SMTP.
8. Important events are logged as JSON and counted ([ADR-005](adr/ADR-005-structured-logging-and-metrics.md)).

## Architecture changes since Milestone 3
The architecture style (modular monolith, one database) did not change. These parts were added or corrected:

| # | What changed | Why | Influenced by |
|---|---|---|---|
| 1 | **In-process event bus** with `ReservationCreated` and `TripCancelled` events ([ADR-004](adr/ADR-004-in-process-domain-events.md)). Container and component diagrams show it. | Moderators need driver reliability data and the team needs an audit trail. Writing these records inside the booking code would couple modules and let a secondary failure break a booking. | Quality attributes: modifiability, reliability. Moderation requirement. |
| 2 | **New consumers:** audit (`modules/audit`) and driver-cancellation statistics. Both are idempotent (a repeated `eventId` is ignored). | At-least-once delivery can repeat an event; the effect must not be repeated. | Failure case: duplicate event. Tests: `consumer.test.js`, `driverCancellationStats.test.js`. |
| 3 | **Structured logging and metrics** (`shared/logger.js`, `GET /api/metrics`) ([ADR-005](adr/ADR-005-structured-logging-and-metrics.md)). | A rejected booking or failed login left no trace and nothing could be counted. | Observability plan ([observability.md](observability.md)), security plan ([security.md](security.md)). |
| 4 | **One event bus instead of two**, and removal of leftover code from merged branches (duplicate `eventBus` import, stray route lines). | The backend did not start: `app.js` declared `eventBus` twice and `reservations/routes.js` had a syntax error. The unit tests did not catch it because they never loaded `app.js`. | Implementation problem. Now covered by `app.test.js`, which loads the whole app. |
| 5 | **`ws` WebSocket transport for the Supabase client** (backend and worker) and a test setup file (`src/test-setup.js`). | On Node 20 supabase-js failed at startup (no native WebSocket), and one test only passed when a developer `.env` existed. The instructor must be able to clone and run the tests without extra files. | Implementation problem, reproducibility requirement. |
| 6 | **In-app notifications**: a notification bell in the web app (polls `GET /api/notifications` every 15 s, toast for new items), and `reserve_seat()` / `cancel_reservation()` now put the name of the passenger into the driver notification. | Drivers only got e-mails (nothing at all without SMTP) and did not know who booked. The notification is still created in the same transaction as the reservation, and RLS lets each user read only own notifications. | Requirement FR7 (notifications), usability. |

## Quality attributes and where they are handled
| Attribute | Decision |
|---|---|
| Consistency (no double booking) | `reserve_seat()` transaction, `UNIQUE (trip_id, passenger_id)`, `CHECK (seats_available >= 0)` |
| Security | JWT + verified university e-mail, RLS with user-scoped client, secrets in `.env` ([security.md](security.md)) |
| Modifiability | module folders with public `index.js`, facade, event bus |
| Reliability | isolated and idempotent event consumers, worker marks failed e-mails |
| Observability | JSON logs, counters, `/health` ([observability.md](observability.md)) |
| Testability | injected dependencies (client factory, event publisher), fake PostgREST in repository tests |

## Architecture Decision Records
| ADR | Decision | Status |
|---|---|---|
| [ADR-001](adr/ADR-001-modular-monolith.md) | Layered modular monolith with one PostgreSQL database | Accepted |
| [ADR-002](adr/ADR-002-atomic-seat-reservation.md) | Atomic seat reservation inside PostgreSQL | Accepted |
| [ADR-003](adr/ADR-003-facade-pattern.md) | Facade for the trip and reservation flow | Accepted |
| [ADR-004](adr/ADR-004-in-process-domain-events.md) | In-process domain events for audit and statistics (after Milestone 3) | Accepted |
| [ADR-005](adr/ADR-005-structured-logging-and-metrics.md) | Structured JSON logs and counters (after Milestone 3) | Accepted |

## Known limitations
- Events, audit records, statistics and metrics are in memory: lost on restart, not shared between instances, events are not retried ([ADR-004](adr/ADR-004-in-process-domain-events.md)).
- `reserve_seat()` concurrency safety is argued from the SQL design; it is not proven by an automated test against a real database.
- A cancelled passenger cannot book the same trip again (unique constraint), see ADR-002.
- Deployment is local; there is no public URL ([deployment.md](deployment.md)).
