# Observability plan

How the team understands what the system is doing and notices a failure.
Implemented in `backend/src/shared/logger.js`; verified by `app.test.js` and `reservations/service.test.js`.

## Logs
One JSON object per line on stdout (`time`, `level`, `event`, plus fields). Tokens, passwords and e-mail addresses are never logged; user and trip IDs are.

| Event | Level | When | Fields |
|-------|-------|------|--------|
| `auth_failed` | warn | missing/invalid token, or user is not a verified university user | `reason`, `path`, `userId` (if known) |
| `admin_access_denied` | warn | non-admin calls an admin route | `userId`, `path` |
| `reservation_created` | info | seat reserved | `reservationId`, `tripId` |
| `reservation_rejected` | warn | no seats, trip unavailable, invalid request | `tripId`, `status`, `reason` |
| `trip_cancelled` | info | driver cancels a trip (feeds the driver-cancellation statistic) | `tripId`, `driverId` |
| `event_consumer_failed` | error | an event subscriber (audit, statistics) threw. The business operation still succeeds | `eventType`, `eventId`, `message` |
| `request_failed` | error | any unhandled error, HTTP 5xx | `method`, `path`, `message` |

The notification worker logs `Notification <id> failed: ...` and sets `notifications.status = 'failed'` for every e-mail it could not send.

## Metrics
`logger.js` counts every logged event by name. `GET /api/metrics` (admin only) returns the counters, for example:

```json
{ "reservation_created": 42, "reservation_rejected": 7, "auth_failed": 3, "request_failed": 0 }
```

Main metric: **`reservation_rejected` per hour**, together with the ratio `reservation_rejected / (reservation_created + reservation_rejected)`. A sudden rise means seats run out (normal at rush hour) or the booking function is failing.
Other useful numbers: `auth_failed` (login problems or probing), `request_failed` (server errors, target 0), `notifications` rows with `status = 'failed'` (SQL: `select count(*) from notifications where status = 'failed'`).

Per-driver cancellations are counted by `DriverCancellationStats` (event `TripCancelled`) for moderation.

## How a failure is noticed

| Failure | Signal | Who and how |
|---------|--------|-------------|
| Database or Supabase unavailable | `request_failed` (level `error`) lines, users get `500` | Administrator watches the backend log (`grep '"level":"error"'`); `GET /health` is used by a deployment health check. |
| Bookings suddenly fail | `reservation_rejected` counter jumps, `reason` shows why | Administrator opens `/api/metrics` and compares with the usual level. |
| E-mail provider down | `notifications.status = 'failed'` rows, worker error log | Administrator runs the SQL query above. Failed rows can be reset to `pending` to retry. |
| Audit/statistics consumer broken | `event_consumer_failed` | Visible in the log; reservations keep working because subscribers are isolated. |
| Someone probes the API | many `auth_failed` for one `path` | Administrator greps the log for `auth_failed`. |

## Limitations
- Counters are in memory: they reset when the backend restarts and are per instance.
- There is no alerting platform. Detection relies on the administrator reading logs/metrics. A next step would be shipping the JSON logs to a log service and alerting on `level = error`.
