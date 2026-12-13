# Architecture

The application is a modular monolith. The React client talks only to versioned REST endpoints. Express applies security middleware, then authentication, validation, and controllers. Controllers delegate to services. Services own business rules and transactions. Repositories are the only layer that runs SQL.

```mermaid
flowchart LR
  browser[ReactClient] --> api[ExpressApi]
  api --> auth[JwtAndValidation]
  auth --> services[Services]
  services --> repos[Repositories]
  repos --> db[PostgreSQL]
  services --> cache[RedisOptional]
```

Dashboard reads try Redis first. A miss, a disabled cache, or a connection error falls through to PostgreSQL. Contract writes invalidate `dashboard:stats:*` after commit.

## Request path

1. Helmet, CORS limited to `FRONTEND_ORIGIN`, and JSON parsing.
2. Auth routes pass through a rate limiter.
3. Protected routes require `Authorization: Bearer`.
4. Zod schemas reject unexpected contract fields such as `role`, `isDeleted`, and `version` on update (`expectedVersion` is explicit).
5. Services enforce ownership. A user who does not own a contract receives 404, so private records are not disclosed.
6. Multi-table writes use one PostgreSQL client inside `withTransaction`. The client is released after commit or rollback.

## Authentication

Signup always stores the `USER` role. An initial admin is created by `npm run seed` from environment variables. Access tokens expire according to `JWT_EXPIRES_IN` (default one hour) and include `sub` and `role`. The middleware still loads the user from the database, so authorization uses the current role.

The browser keeps the access token in `localStorage`. That is convenient for this assignment and avoids a refresh-token design. It is weaker against XSS than an HttpOnly cookie. The token lifetime stays short, and the API never returns password hashes.

## Concurrency

Contract updates send `expectedVersion`. The service locks the row with `SELECT ... FOR UPDATE`, compares the version, and updates with `WHERE version = $expected`. A mismatch returns 409. Unchanged payloads do not write a snapshot or audit row.

## Versioning

Creating a contract stores snapshot version 1. A real update increments `contracts.version` and stores a snapshot of the new state under that version number. Older snapshots remain. There is no restore endpoint, so history stays immutable through the API. Comparison loads two snapshots and returns field-level changes.

## Audit

`audit_logs` is insert-only in the API. Events cover creation, updates, status changes, and soft deletion, with old and new values in JSONB.

## Dashboard

Counts and recent lists are SQL aggregates filtered by `created_by` for users and unfiltered (except soft-deleted rows) for admins.
