const { query } = require('../config/database');

const PUBLIC_COLUMNS = 'id, name, email, role, created_at, updated_at';

async function findByEmail(email, client) {
  const result = await query(
    `SELECT id, name, email, password_hash, role, created_at, updated_at
     FROM users WHERE email = $1`,
    [email],
    client
  );
  return result.rows[0] || null;
}

async function findById(id, client) {
  const result = await query(
    `SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`,
    [id],
    client
  );
  return result.rows[0] || null;
}

async function createUser({ name, email, passwordHash, role }, client) {
  const result = await query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING ${PUBLIC_COLUMNS}`,
    [name, email, passwordHash, role],
    client
  );
  return result.rows[0];
}

module.exports = { findByEmail, findById, createUser };
