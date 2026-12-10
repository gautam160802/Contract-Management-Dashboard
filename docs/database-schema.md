# Database schema

PostgreSQL stores every persistent record. Tables are created by `backend/src/database/migrations/001_init.sql`. The migration runner records applied files in `schema_migrations`.

```mermaid
erDiagram
  users ||--o{ contracts : creates
  users ||--o{ contract_versions : changes
  users ||--o{ audit_logs : performs
  contracts ||--o{ contract_parties : has
  contracts ||--o{ contract_versions : snapshots
  contracts ||--o{ audit_logs : records
```

## users

| Column | Notes |
| --- | --- |
| id | UUID primary key |
| name | VARCHAR(100) |
| email | unique VARCHAR(255), indexed |
| password_hash | bcrypt hash |
| role | `ADMIN` or `USER` |
| created_at, updated_at | timestamptz |

## contracts

| Column | Notes |
| --- | --- |
| id | UUID primary key |
| title | required |
| description | text |
| start_date, end_date | `end_date >= start_date` |
| status | `DRAFT`, `ACTIVE`, `EXECUTED`, `EXPIRED` |
| created_by, updated_by | foreign keys to users |
| version | integer greater than zero |
| is_deleted, deleted_at | soft delete |
| created_at, updated_at | timestamptz |

Indexes: `status`, `created_at`, `updated_at`, `created_by`, and a partial index on `(status, updated_at)` where `is_deleted = false`.

## contract_parties

A contract has many parties (`name`, optional `email`, optional `party_type`). Indexed by `contract_id`. Updates replace the party set inside the contract transaction.

## contract_versions

Unique `(contract_id, version_number)`. `snapshot` is JSONB containing title, description, dates, status, version, and parties. Indexed by contract and version number.

## audit_logs

Append-only from the API. Indexed by `(contract_id, created_at)`. `changes` is a JSON array of `{ field, old, new }`.

## Lifecycle

`DRAFT` can become `ACTIVE`. `ACTIVE` can become `EXECUTED` or `EXPIRED`. `EXECUTED` and `EXPIRED` are terminal. `EXPIRED` is a manual transition. There is no scheduled expiry job.

Listing, details, and dashboard queries exclude `is_deleted = true`. Soft delete does not remove versions or audit rows.
