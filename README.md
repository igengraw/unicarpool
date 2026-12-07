# University Carpooling System (UniCarpool)

## Problem summary
Getting to university can be inconvenient for students without a car, or whose public transport does not match their schedule. At the same time, some students drive to university with empty seats. There is no simple place where students can find each other and arrange a shared trip.

Our system connects students who need a ride with students who can offer one. A user can create a trip, search for trips, reserve a seat, and see basic information about the driver and trip. Out of scope: payments, taxi services, car rental, full GPS navigation.

## Main functionality
- Registration and login for **verified university e-mail** users only.
- Driver creates, edits and cancels a trip (origin, destination, time, seats).
- Passenger searches trips by route and time window, and reserves or cancels a seat. Seat reservation is atomic (no double booking).
- E-mail notifications to the driver (new/cancelled reservation) and to passengers (trip changed/cancelled) through a background worker.
- In-app notification bell: the driver sees who reserved or cancelled a seat (updates every 15 s).
- Reports about users or trips; administrator can review them.
- Internal events (`ReservationCreated`, `TripCancelled`) feed an audit record and a driver-cancellation statistic.

## Technologies
React + Vite (frontend), Node.js + Express (backend API and worker), Supabase (PostgreSQL, Auth, Row Level Security), `node:test` (tests), Nodemailer (SMTP).

## Team
| Full name | Student ID | GitHub |
|---|---|---|
| Arsen Rakhymzhan| 230107014 | Senchik01 |
| Azamat Mauiya | 230118001 | igengraw |
| Razbekov Alisher | 230107052 | 230107052 |
| Beisen Adilov | 220103323| beysen-nr |

## Architecture
Layered modular monolith with 4 containers: **Web App** (React) -> **Backend API** (Node.js/Express) -> **Database** (Supabase PostgreSQL), plus a **Notification Worker** (Node.js).

![Container diagram](docs/diagrams/container-diagram.png)

More diagrams: [component](docs/diagrams/component-diagram.png), [deployment](docs/diagrams/deployment-diagram.png). Full explanation and the list of changes since Milestone 3: **[docs/architecture.md](docs/architecture.md)**.

- Decision records: [ADR-001](docs/adr/ADR-001-modular-monolith.md), [ADR-002](docs/adr/ADR-002-atomic-seat-reservation.md), [ADR-003](docs/adr/ADR-003-facade-pattern.md), [ADR-004](docs/adr/ADR-004-in-process-domain-events.md), [ADR-005](docs/adr/ADR-005-structured-logging-and-metrics.md)
- Other documentation: [Deployment](docs/deployment.md), [Security plan](docs/security.md), [Observability plan](docs/observability.md), [Architecture style choice](docs/architecture/architecture-choice.md)
- Rules: the browser talks only to our Backend API (never directly to Supabase); the Backend queries the database *as the signed-in user*, so Row Level Security protects data even if our code has a bug; the `service_role` key lives only in `backend/.env` / `worker/.env` and is never committed.

## Repository structure
```
db/schema.sql        tables, functions, triggers, Row Level Security (run in Supabase)
docs/                architecture, ADRs, deployment, security and observability plans
frontend/            Web App (React + Vite + CSS)
backend/src/modules/ identity, trips, reservations, notifications, moderation
backend/src/facade/  TripReservationFacade (Facade pattern for create/search/reserve)
worker/              Notification Worker (sends queued e-mails)
```
Each backend module has layers: `routes.js` (API) -> `service.js` (application rules) -> `repository.js` / Supabase (data access). Modules expose only `index.js`.

## Getting started
Requirements: Node.js 18+ (22 recommended), Git, a free Supabase project. Full instructions, environment variables and troubleshooting: **[docs/deployment.md](docs/deployment.md)**.

```bash
git clone git@github.com:igengraw/unicarpool.git && cd unicarpool
# 1. Supabase: run db/schema.sql in the SQL Editor, keep "Confirm email" enabled
# 2. Backend
cd backend && cp .env.example .env      # fill in SUPABASE_URL, SUPABASE_ANON_KEY, UNIVERSITY_EMAIL_DOMAIN
npm ci && npm start                      # http://localhost:3000/health
# 3. Frontend (new terminal)
cd frontend && npm ci && npm run dev     # http://localhost:5173   (build: npm run build)
# 4. Worker (new terminal; without SMTP settings e-mails are printed to the console)
cd worker && cp .env.example .env && npm ci && npm start
```

## Run the tests
```bash
cd backend
npm ci
npm test
```
No `.env` file and no Supabase project are needed: tests use fake configuration (`backend/src/test-setup.js`) and a fake database/network. They cover: seat reservation (success, no seats, missing trip), authentication and university-e-mail rules, the facade, the trips repository against a fake PostgREST server (RLS-hidden trip gives 404, search wildcards escaped, DB failure does not leak details), duplicate events not repeated (audit, cancellation statistics), logging/metrics, and an app smoke test (anonymous user gets 401).

## Known limitations
- Audit records, cancellation statistics and metrics are kept **in memory** (lost on restart, per instance). A database table is the next step.
- The event bus is in-process (no broker); events are not retried or persisted.
- No rate limiting on login; the JWT is stored in the browser's `localStorage` (see [security plan](docs/security.md)).
- Run only **one** notification worker instance (no row locking); failed e-mails are marked `failed` and not retried automatically.
- No public deployment: the system is started locally ([deployment instructions](docs/deployment.md)).
- Notifications and moderation endpoints have only basic features; payments and live GPS are out of scope.

## Team contributions
| Member | Contribution | Repository evidence |
|---|---|---|
| Arsen Rakhymzhan (Senchik01) | Reservation tests (success, no seats, missing trip ID); enforced verified university e-mail authentication with tests; Milestone 3 container/component diagrams and ADR updates; `ReservationCreated` event with an idempotent audit consumer and its tests; architecture-style choice document | [PR #4](https://github.com/igengraw/unicarpool/pull/4), [PR #5](https://github.com/igengraw/unicarpool/pull/5), [PR #6](https://github.com/igengraw/unicarpool/pull/6), [PR #8](https://github.com/igengraw/unicarpool/pull/8), [PR #1](https://github.com/igengraw/unicarpool/pull/1) |
| Azamat Mauiya (igengraw) | Project scaffold: backend modules, React frontend, notification worker, database schema with RLS and `reserve_seat()`; repository setup and pull-request reviews/merges | [commit 9b7e1cf](https://github.com/igengraw/unicarpool/commit/9b7e1cf), [PR #7](https://github.com/igengraw/unicarpool/pull/7) (merge) |
| Razbekov Alisher (230107052) | Initial ADR-001 (modular monolith); `TripReservationFacade` (Facade pattern) with unit tests, facade diagram and ADR-003 | [PR #2](https://github.com/igengraw/unicarpool/pull/2), [PR #7](https://github.com/igengraw/unicarpool/pull/7), [commit 1801312](https://github.com/igengraw/unicarpool/commit/1801312) |
| Beisen Adilov (beysen) | Milestone 2 container diagram; `TripCancelled` event published after a successful cancellation and the driver-cancellation statistic with duplicate-event protection and 3 tests | [PR #3](https://github.com/igengraw/unicarpool/pull/3), [PR #9](https://github.com/igengraw/unicarpool/pull/9), [commit 334b4fd](https://github.com/igengraw/unicarpool/commit/334b4fd) |

## Team workflow
- Never push directly to `main`. Create a branch (`feature/<topic>`), commit often with clear messages, open a Pull Request, another member reviews it.
- Never commit `.env` files or keys (they are in `.gitignore`).
- Every member should own at least one real feature, see the open TODOs in the code (`grep -r TODO backend frontend`).
