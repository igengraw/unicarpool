# Deployment (reproducible local deployment)

Deployment diagram: [diagrams/deployment-diagram.png](diagrams/deployment-diagram.png)

Everything runs on one developer machine; the only hosted part is the free Supabase project (PostgreSQL + Auth).

```
Browser --> Frontend (Vite, :5173) --/api proxy--> Backend API (Express, :3000) --> Supabase (PostgreSQL + Auth)
                                                                                    ^
                                           Notification Worker (Node.js) -----------+--> SMTP server (optional)
```

## 1. Required software
| Software | Version | Needed for |
|---|---|---|
| Node.js + npm | 18 or newer (22 recommended) | backend, worker, frontend |
| Git | any | clone |
| Supabase account | free plan | database and authentication |
| SMTP account | optional | real e-mails. Without it the worker prints e-mails to its console |

## 2. Get the code
```bash
git clone git@github.com:igengraw/unicarpool.git
cd unicarpool
```

## 3. Database setup (Supabase)
1. Create a project at https://supabase.com.
2. *SQL Editor* -> paste the whole [`db/schema.sql`](../db/schema.sql) -> **Run**. It creates the tables, the functions `reserve_seat` / `cancel_reservation`, the notification trigger and all Row Level Security policies.
3. *Authentication -> Providers -> Email*: keep **Confirm email** enabled (the backend only accepts verified university e-mails).
4. *Project Settings -> API*: copy the **Project URL**, the **anon** key and the **service_role** key.
5. Optional, to get an administrator: register one user, then run the commented `update public.profiles set role = 'admin' ...` line at the end of `db/schema.sql` with that user's id.

## 4. Environment variables
Create the files from the templates. Real values are never committed (`.env` is git-ignored).

```bash
cp backend/.env.example backend/.env
cp worker/.env.example  worker/.env
```

**backend/.env**
| Variable | Required | Meaning |
|---|---|---|
| `SUPABASE_URL` | yes | Project URL |
| `SUPABASE_ANON_KEY` | yes | anon key (requests run as the signed-in user, RLS applies) |
| `UNIVERSITY_EMAIL_DOMAIN` | yes | only verified e-mails of this domain may use the API, e.g. `sdu.edu.kz` |
| `SUPABASE_SERVICE_ROLE_KEY` | no | only for admin-only server tasks. Secret |
| `PORT` | no | default `3000` |
| `CORS_ORIGIN` | no | frontend origin, default `http://localhost:5173` |

**worker/.env**
| Variable | Required | Meaning |
|---|---|---|
| `SUPABASE_URL` | yes | Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | the worker reads all pending notifications. Secret |
| `POLL_INTERVAL_MS` | no | default `10000` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | no | leave `SMTP_HOST` empty in development |

The frontend needs no variables: it calls `/api`, which Vite proxies to the backend.

## 5. Install, test, build, start
Run each block in its own terminal (the last three keep running).

```bash
# Install + test the backend (tests need no .env and no Supabase)
cd backend
npm ci
npm test                 # expected: all tests pass

# Start the backend API
npm start                # http://localhost:3000   check: GET /health -> {"status":"ok"}
```
```bash
# Frontend: build command, then start
cd frontend
npm ci
npm run build            # production bundle in frontend/dist
npm run dev              # http://localhost:5173  (development server with API proxy)
```
```bash
# Notification worker
cd worker
npm ci
npm start                # prints "Notification Worker started"
```

## 6. Smoke check
1. `curl http://localhost:3000/health` returns `{"status":"ok"}`.
2. `curl -i -X POST http://localhost:3000/api/reservations` returns `401` (protected route refuses anonymous callers).
3. Open http://localhost:5173, register with an e-mail of `UNIVERSITY_EMAIL_DOMAIN`, confirm the e-mail, sign in, create a trip, reserve a seat with a second account.
4. Operational counters (admin account only): `GET /api/metrics`.

## 7. Troubleshooting
| Symptom | Cause / fix |
|---|---|
| `Missing environment variables: ...` at backend start | `backend/.env` is missing or incomplete. Copy it from `.env.example` |
| `403 Verified university email required` | the e-mail is not confirmed, or its domain differs from `UNIVERSITY_EMAIL_DOMAIN` |
| Warning "Node.js 20 and below are deprecated" | harmless; the project passes the `ws` package as WebSocket transport so Node 18/20 work. Node 22 removes the warning |
| Frontend shows network errors | backend is not running on port 3000 |

## 8. Production notes
Not deployed publicly for this milestone. A production setup would run the backend and worker as two processes (for example two container instances), serve `frontend/dist` as static files behind HTTPS, set `CORS_ORIGIN` to that URL and keep the secrets in the host's secret store. Run exactly **one** worker instance (no row locking yet).
