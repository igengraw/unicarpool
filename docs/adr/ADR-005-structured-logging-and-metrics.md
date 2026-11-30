# ADR-005: Structured JSON logs and in-memory counters for observability

**Status:** Accepted (implemented in `backend/src/shared/logger.js`, `GET /api/metrics`)

## Context
The project needs to show how the team notices a failure (rejected bookings, authentication problems, server errors). Before this change the backend only used `console.error` for unexpected errors, so a rejected booking or a probing client left no trace, and nothing could be counted.

## Decision
Log every important business and security event as one JSON line on stdout (`time`, `level`, `event`, fields) through `shared/logger.js`: `auth_failed`, `admin_access_denied`, `reservation_created`, `reservation_rejected`, `trip_cancelled`, `event_consumer_failed`, `request_failed`. The same function increments a counter per event name. `GET /api/metrics` (admin only) returns the counters. Tokens, passwords and e-mail addresses are never logged. The full list and the failure-detection table are in [observability.md](../observability.md).

## Reasons
- JSON lines are readable by a human and can later be shipped to any log service without changing the code.
- Counting the same events that are logged keeps the logs and the metrics consistent, with no extra dependency.
- Admin-only access keeps operational data away from students.

## Alternative considered
1. Plain `console.log` text: easy, but hard to filter and impossible to count.
2. Prometheus + Grafana or a logging SaaS: real monitoring, but needs extra services and hosting that a university prototype does not have.

## Consequences
**Positive:** every rejected booking and failed login is visible; metrics are testable (`app.test.js`, `reservations/service.test.js`).

**Negative:** counters reset on restart and are per instance; there is no alerting, so the administrator has to look at the logs and `/api/metrics`. Replacing the in-memory counters with a metrics library is a small change because all counting goes through `logger.js`.
