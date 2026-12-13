# Contract Management Dashboard

Authenticated users register, sign in, and manage contracts through a React dashboard backed by Express and PostgreSQL. Admins see every contract. Users see and change only the contracts they created. Deletes are soft. Every real edit stores a version snapshot and an audit event.

## Features

- Signup and login with bcrypt passwords and short-lived JWTs
- Admin and user roles, enforced on the server
- Contract create, list, detail, update, and soft delete
- Multiple parties per contract
- Server-side search, status filter, date overlap filter, sort, and pagination
- Status workflow: Draft to Active, Active to Executed or Expired
- Immutable version history and field-level comparison
- Activity timeline
- Dashboard counts and recent contracts from PostgreSQL
- Optimistic concurrency with HTTP 409

## Technology stack

Frontend: React, Vite, JavaScript, Tailwind CSS, React Router, Axios, Context, Lucide.

Backend: Node.js, Express, CommonJS, PostgreSQL, `pg`, JWT, bcrypt, Zod, Pino, Helmet, express-rate-limit.

Tests: Jest and Supertest. Docker Compose is optional for PostgreSQL.

## Architecture

The backend is a modular monolith:

Client → routes → auth / role / validation middleware → controller → service → repository → PostgreSQL.

Controllers do not contain SQL. Services own transitions, ownership, and transactions. Repositories use parameterized queries. See [docs/architecture.md](docs/architecture.md).

## Folder structure

```
backend/src        config, routes, middleware, controllers, services, repositories, database
backend/tests      auth, contract, and authorization tests
frontend/src       api, context, components, pages, routes
docs               architecture, schema, API, OpenAPI
docker-compose.yml optional PostgreSQL
```

## Database schema

Five tables: `users`, `contracts`, `contract_parties`, `contract_versions`, `audit_logs`. Foreign keys, check constraints, and the indexes from the assignment live in `backend/src/database/migrations/001_init.sql`. Details and the ER diagram are in [docs/database-schema.md](docs/database-schema.md).

## Setup on Windows

1. Install Node.js 20+ and PostgreSQL 14+ (or start Docker Desktop and use Compose).
2. Create two databases:

```sql
CREATE DATABASE contract_dashboard;
CREATE DATABASE contract_dashboard_test;
```

If `psql` is on your PATH:

```powershell
psql -U postgres -c "CREATE DATABASE contract_dashboard;"
psql -U postgres -c "CREATE DATABASE contract_dashboard_test;"
```

With Docker, from the repo root:

```powershell
docker compose up -d postgres
```

The Compose file creates `contract_dashboard` and, on a fresh volume, `contract_dashboard_test`.

## PostgreSQL configuration

Default local URL used by the examples:

`postgresql://postgres:postgres@localhost:5432/contract_dashboard`

Change the user, password, host, or database name in `backend/.env` to match your installation. The API does not create the database itself.

## Environment variables

Copy the examples and edit secrets before sharing a machine:

```powershell
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
```

| Variable | Purpose |
| --- | --- |
| DATABASE_URL | Application database |
| TEST_DATABASE_URL | Jest database. Must differ from DATABASE_URL |
| JWT_SECRET | Signing key, at least 16 characters |
| JWT_EXPIRES_IN | Access token lifetime, default `1h` |
| FRONTEND_ORIGIN | CORS origin |
| ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD | Initial administrator |
| SEED_DEMO, DEMO_USER_* | Optional sample user and contracts |
| VITE_API_URL | Frontend API base, usually `http://localhost:4000/api/v1` |

Do not commit `.env`.

## Migrations

```powershell
cd backend
npm install
npm run migrate
```

## Admin seed

`npm run seed` creates the admin from `ADMIN_EMAIL` when that user does not exist. With `SEED_DEMO=true` and demo user variables set, it also creates a standard user and sample contracts. Passwords are hashed. Nothing secret is hardcoded in source.

## Backend

```powershell
cd backend
npm run dev
```

`npm start` runs without nodemon. The API listens on port 4000.

## Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. `npm run build` writes a production bundle. `npm run preview` serves that bundle.

## API endpoints

| Method | Path | Auth |
| --- | --- | --- |
| POST | /api/v1/auth/signup | Public |
| POST | /api/v1/auth/login | Public |
| GET | /api/v1/auth/me | Bearer |
| POST, GET | /api/v1/contracts | Bearer |
| GET, PATCH, DELETE | /api/v1/contracts/:id | Bearer |
| GET | /api/v1/contracts/:id/versions | Bearer |
| GET | /api/v1/contracts/:id/versions/:version | Bearer |
| GET | /api/v1/contracts/:id/versions/compare | Bearer |
| GET | /api/v1/contracts/:id/activity | Bearer |
| GET | /api/v1/dashboard/stats | Bearer |

Request and response examples are in [docs/api-documentation.md](docs/api-documentation.md) and [docs/openapi.yaml](docs/openapi.yaml). Swagger UI is served at `http://localhost:4000/api/docs` while the API is running.

## Authentication flow

1. Signup or login returns a JWT and the public user.
2. The React auth context stores the token in `localStorage` and loads `/auth/me` on refresh.
3. Axios sends `Authorization: Bearer`.
4. A 401 clears the token and returns the user to login.
5. Logout removes the token locally. Tokens expire on their own. There is no refresh-token endpoint.

Trade-off: `localStorage` is readable by any script on the page, so a successful XSS attack could steal a token until it expires. An HttpOnly cookie would reduce that risk and was skipped to keep the assignment to a single short-lived bearer token.

## Role matrix

| Action | User | Admin |
| --- | --- | --- |
| Create contract | Yes | Yes |
| List / view | Own contracts | All contracts |
| Update / soft delete | Own contracts | All contracts |
| Versions and activity | Own contracts | All contracts |
| Dashboard stats | Own contracts | Organization-wide |
| Choose ADMIN at signup | No | No |

Public signup cannot set a role. The seed script is the supported way to create an admin.

## Contract lifecycle

`DRAFT → ACTIVE → EXECUTED`

`ACTIVE → EXPIRED`

Executed and expired contracts cannot move again. Expired is a manual status, not a nightly job. Say so when demonstrating a contract that passed its end date but is still Active: someone must mark it Expired.

## Version history

Create writes snapshot 1. A patch that changes title, description, dates, status, or parties locks the row, checks `expectedVersion`, saves the new snapshot, increments version, and writes an audit row. An identical patch does not. If two people edit version 3, the second request gets 409 and the UI asks them to reload.

Comparison is a basic field diff. There is no restore action, so history is not rewritten.

## Performance

- SQL `LIMIT` / `OFFSET` and a separate count query
- Whitelisted sort columns
- Party names loaded with `json_agg`, not a query per row
- Indexes for email, status, dates, owner, parties, versions, and audit
- Debounced search on the contract list
- Optional Redis cache for dashboard statistics (`REDIS_ENABLED=false` skips it)

## Security

Bcrypt hashes, JWT verification and expiry, role and ownership checks, Zod validation, parameterized SQL, Helmet, CORS locked to the frontend origin, auth rate limits, generic 500 messages in production, and no password or token logging. Sort fields and searchable text are constrained. Protected columns are not mass-assignable.

## Testing

```powershell
cd backend
npm test
cd ../frontend
npm test
```

Jest points at `TEST_DATABASE_URL` and refuses to run when that URL equals `DATABASE_URL`. Each test truncates application tables. Do not point the test URL at a database you care about.

The suite covers signup, duplicate and invalid input, login, missing, invalid, and expired tokens, the admin-role lock, contract CRUD, search, filters, pagination, sorting, status rules, soft delete, snapshots, unchanged updates, compare, conflicts, and user versus admin access.

## Decisions and trade-offs

- PostgreSQL instead of MongoDB because parties, versions, and audit rows are relational and need transactions.
- A small SQL migration runner instead of an ORM, so queries stay visible.
- Bearer tokens instead of cookie sessions, documented above.
- Snapshots copy the contract state after each successful write, including version 1 at creation, so old versions remain readable after later edits.
- 404 for another user's contract instead of 403, to avoid leaking ids.
- No automatic expiry and no WebSockets. CSV export, optional Redis caching, Docker Compose for the full stack, and GitHub Actions CI are included.

## Known limitations

- Offset pagination gets slower on very large tables. Keyset pagination would be the next step.
- Expired status is manual.
- Access tokens in `localStorage` are XSS-sensitive.
- The API does not restore an old version.
- `psql` was not on the Windows PATH in this workspace. PostgreSQL is provided by `docker compose up -d postgres`. The API still needs that database running before migrate, seed, test, or `npm run dev`.

## Scripts

Backend: `npm run dev`, `npm start`, `npm test`, `npm run migrate`, `npm run seed`.

Frontend: `npm run dev`, `npm run build`, `npm run preview`, `npm test`, `npm run test:watch`.

## Role-based UI

The API remains the source of truth. Users only receive their own contracts; admins receive every non-deleted contract. The React app mirrors that scope: the sidebar and contract list say whether you are looking at your contracts or the whole organization, and edit/delete controls render only when `canManageContract` matches the same rule. `RoleProtectedRoute` allows `ADMIN` and `USER`. Any other role, or a direct visit to a page outside that set, lands on `/unauthorized`. Hiding a button does not grant access; a forged request still gets 401, 403, or 404 from Express.

## Redis caching

Dashboard statistics are the cached read. Keys are `dashboard:stats:admin` and `dashboard:stats:user:<id>`, so an admin payload is never returned to a user. TTL defaults to 60 seconds (`REDIS_TTL_SECONDS`). Creating, updating, or soft-deleting a contract deletes keys with the `dashboard:stats:` prefix after the PostgreSQL transaction commits. PostgreSQL stays the source of truth. If Redis is disabled, down, or slow, the service logs a warning and reads from PostgreSQL. Set `REDIS_ENABLED=false` for local development without Redis. Tests force the cache off.

## CSV export

`GET /api/v1/contracts/export` uses the same auth, search, status, date, and sort rules as the list endpoint and streams every match up to `EXPORT_MAX_ROWS` (default 5000). The contracts page Export CSV button sends the current filters and downloads `contracts-YYYY-MM-DD.csv`. Cells that start with `=`, `+`, `-`, `@`, or a tab are prefixed so spreadsheets do not treat them as formulas.

## Docker

`docker compose up --build` starts PostgreSQL, Redis, the API on http://localhost:4000, and the UI on http://localhost:8080. The backend container runs migrations once under a Postgres advisory lock, then starts the API. Seed the admin after the stack is up:

```powershell
docker compose exec backend node src/database/seed.js
```

Copy `backend/.env.example` to `backend/.env` first. Compose overrides `DATABASE_URL`, `REDIS_URL`, and `FRONTEND_ORIGIN` so containers talk to each other. The browser still calls `http://localhost:4000/api/v1`. Local `npm run dev` does not require Docker.

## Deploy

The hosted app is one Node service. It runs migrations, seeds the admin and demo user when those accounts are missing, then serves the API and the built React app on the same URL. The browser calls `/api/v1`, so CORS stays same-origin. Redis is left off. PostgreSQL is still the database.

1. Create a free Postgres database on [Neon](https://neon.tech) and copy the connection string. It should include `sslmode=require`.
2. Push this repo to GitHub.
3. In [Render](https://dashboard.render.com), choose **New → Blueprint** and select this repository. Render reads `render.yaml`.
4. When Render asks for secrets, set:
   - `DATABASE_URL` to the Neon connection string
   - `ADMIN_PASSWORD` to the admin login password
   - `DEMO_USER_PASSWORD` to the demo user password
5. Deploy. The public URL is the Render service URL. Health check: `/api/v1/health`.

Sign in with `admin1@example.com` and the admin password you set, or `user@example.com` and the demo password. The free Render service sleeps after inactivity and the first request after sleep can take half a minute. Changing a contract still writes to Postgres. Dashboard statistics are not cached unless you add Redis and set `REDIS_ENABLED=true`.

Local `npm run dev` is unchanged. Leave `SERVE_FRONTEND` unset or `false` on your machine.

## GitHub Actions

`.github/workflows/ci.yml` runs on push and pull request. The backend job starts Postgres, creates `contract_dashboard_test`, migrates, and runs Jest. The frontend job runs Vitest and `npm run build`. The workflow does not deploy and does not use production credentials. Redis is disabled in CI.

## Environment variables

`REDIS_URL`, `REDIS_ENABLED`, `REDIS_TTL_SECONDS`, and `EXPORT_MAX_ROWS` are documented in `backend/.env.example`.
