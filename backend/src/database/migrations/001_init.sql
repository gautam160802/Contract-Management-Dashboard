CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS schema_migrations (
  id TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'USER',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_role_check CHECK (role IN ('ADMIN', 'USER'))
);

CREATE UNIQUE INDEX idx_users_email ON users (email);

CREATE TABLE contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
  created_by UUID NOT NULL REFERENCES users (id),
  updated_by UUID REFERENCES users (id),
  version INTEGER NOT NULL DEFAULT 1,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT contracts_status_check CHECK (status IN ('DRAFT', 'ACTIVE', 'EXECUTED', 'EXPIRED')),
  CONSTRAINT contracts_version_check CHECK (version > 0),
  CONSTRAINT contracts_date_check CHECK (end_date >= start_date)
);

CREATE INDEX idx_contracts_status ON contracts (status);
CREATE INDEX idx_contracts_created_at ON contracts (created_at DESC);
CREATE INDEX idx_contracts_updated_at ON contracts (updated_at DESC);
CREATE INDEX idx_contracts_created_by ON contracts (created_by);
CREATE INDEX idx_contracts_active_status_updated
  ON contracts (status, updated_at DESC)
  WHERE is_deleted = FALSE;

CREATE TABLE contract_parties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID NOT NULL REFERENCES contracts (id),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  party_type VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_contract_parties_contract_id ON contract_parties (contract_id);

CREATE TABLE contract_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID NOT NULL REFERENCES contracts (id),
  version_number INTEGER NOT NULL,
  snapshot JSONB NOT NULL,
  changed_by UUID REFERENCES users (id),
  change_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT contract_versions_unique UNIQUE (contract_id, version_number)
);

CREATE INDEX idx_contract_versions_contract_version
  ON contract_versions (contract_id, version_number DESC);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID NOT NULL REFERENCES contracts (id),
  performed_by UUID REFERENCES users (id),
  action VARCHAR(50) NOT NULL,
  changes JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_contract_created
  ON audit_logs (contract_id, created_at DESC);
