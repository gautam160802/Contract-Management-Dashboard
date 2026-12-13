const { Pool, types } = require('pg');
const env = require('./env');
const logger = require('./logger');

types.setTypeParser(1082, (value) => value);

function sslFor(connectionString) {
  if (env.NODE_ENV !== 'production') return undefined;
  if (/localhost|127\.0\.0\.1/.test(connectionString)) return undefined;
  return { rejectUnauthorized: false };
}

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: sslFor(env.DATABASE_URL),
});

pool.on('error', (error) => {
  logger.error({ err: error }, 'Unexpected database pool error');
});

async function query(text, params, client) {
  const executor = client || pool;
  return executor.query(text, params);
}

async function withTransaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      logger.error({ err: rollbackError }, 'Rollback failed');
    }
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, withTransaction };
