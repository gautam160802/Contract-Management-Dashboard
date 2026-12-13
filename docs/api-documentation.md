# API documentation

Base URL: `http://localhost:4000/api/v1`

A machine-readable copy is in [openapi.yaml](openapi.yaml). With the API running, Swagger UI is at [http://localhost:4000/api/docs](http://localhost:4000/api/docs). Use **Authorize** and paste the JWT from login. The token is not stored with `Bearer` typed twice.

Success responses use `success: true`, a `message`, and `data`. List responses also include `pagination`. Errors use `success: false`, `message`, and `errors`.

Send `Authorization: Bearer <token>` on every route except signup, login, and health.

## Auth

### POST /auth/signup

```json
{ "name": "Ava Shah", "email": "ava@example.com", "password": "Password1" }
```

201 returns `{ user, token }`. Role is always `USER`. Duplicate email is 409. Invalid email or a weak password is 422. A `role` field in the body is ignored.

### POST /auth/login

```json
{ "email": "ava@example.com", "password": "Password1" }
```

200 returns `{ user, token }`. Wrong credentials are 401 with a generic message.

### GET /auth/me

200 returns the current user. Missing, invalid, or expired tokens are 401.

## Contracts

### POST /contracts

```json
{
  "title": "Software Maintenance Agreement",
  "description": "Annual support",
  "startDate": "2026-01-01",
  "endDate": "2026-12-31",
  "status": "DRAFT",
  "parties": [
    { "name": "Northwind Labs", "email": "ops@northwind.example", "partyType": "Vendor" }
  ]
}
```

201 creates the contract, parties, version 1, and a `CREATED` audit row in one transaction. Creatable statuses are `DRAFT` and `ACTIVE`.

### GET /contracts

Query: `page`, `limit` (max 50), `search`, `status`, `startDate`, `endDate`, `sortBy` (`createdAt` or `updatedAt`), `order` (`asc` or `desc`).

`search` matches title or party name. `startDate` keeps contracts whose end date is on or after that day. `endDate` keeps contracts whose start date is on or before that day. Together they express an overlap with the range.

Users see contracts they created. Admins see all non-deleted contracts.

### GET /contracts/export

Authenticated CSV download. Query parameters match the list endpoint (`search`, `status`, `startDate`, `endDate`, `sortBy`, `order`). Pagination is ignored. The file includes title, description, status, dates, version, party names, creator email, and timestamps. Access follows the same owner and admin rules as listing. The response `Content-Type` is `text/csv` and `Content-Disposition` is an attachment. Exports stop at `EXPORT_MAX_ROWS`.

### GET /contracts/:id

Returns the contract, parties, creator, updater, and version. Unknown or unauthorized ids return 404.

### PATCH /contracts/:id

```json
{ "expectedVersion": 1, "title": "Updated title", "status": "ACTIVE" }
```

200 with a new version when something changed. 200 without a new version when the payload matches the stored contract. 400 for an illegal status change. 409 when `expectedVersion` is stale. 422 for a bad date range.

### DELETE /contracts/:id

Soft delete. Sets `is_deleted` and `deleted_at` and writes a `DELETED` audit row. 200. Unauthorized callers receive 404.

### GET /contracts/:id/versions

Versions in descending order, with editor, timestamp, and summary.

### GET /contracts/:id/versions/:version

One snapshot.

### GET /contracts/:id/versions/compare?from=1&to=2

Field diff for title, description, dates, status, and parties.

### GET /contracts/:id/activity

Audit events, newest first.

## Dashboard

### GET /dashboard/stats

`total`, `draft`, `active`, `executed`, `expired`, `recentlyCreated`, `recentlyUpdated`. Scoped to the caller unless the caller is an admin.

## Status codes

| Code | When |
| --- | --- |
| 200 | Read or update succeeded |
| 201 | Signup or contract created |
| 400 | Illegal status transition |
| 401 | Missing or bad token |
| 403 | Authenticated but wrong role where a role gate applies |
| 404 | Missing route or contract the caller cannot access |
| 409 | Duplicate email or stale contract version |
| 422 | Validation failed |
| 429 | Auth rate limit exceeded |
| 500 | Unexpected server error, without a stack trace |
