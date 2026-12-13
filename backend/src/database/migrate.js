const fs = require('fs');
const path = require('path');
const { pool } = require('../config/database');

async function migrate() {
  const lockClient = await pool.connect();
  await lockClient.query('SELECT pg_advisory_lock($1)', [842610]);
  try {
    await applyMigrations();
  } finally {
    await lockClient.query('SELECT pg_advisory_unlock($1)', [842610]);
    lockClient.release();
    await pool.end();
  }
}

async function applyMigrations() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const dir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(dir).filter((file) => file.endsWith('.sql')).sort();

  for (const file of files) {
    const existing = await pool.query('SELECT 1 FROM schema_migrations WHERE id = $1', [file]);
    if (existing.rowCount) {
      console.log(`Skipped ${file}`);
      continue;
    }

    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [file]);
      await client.query('COMMIT');
      console.log(`Applied ${file}`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

migrate().catch((error) => {
  console.error(error);
  process.exit(1);
});
