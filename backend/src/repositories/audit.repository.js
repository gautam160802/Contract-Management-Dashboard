const { query } = require('../config/database');

async function insertLog({ contractId, performedBy, action, changes }, client) {
  const result = await query(
    `INSERT INTO audit_logs (contract_id, performed_by, action, changes)
     VALUES ($1, $2, $3, $4::jsonb)
     RETURNING id, contract_id, performed_by, action, changes, created_at`,
    [contractId, performedBy, action, changes ? JSON.stringify(changes) : null],
    client
  );
  return result.rows[0];
}

async function listByContract(contractId, client) {
  const result = await query(
    `SELECT a.id, a.action, a.changes, a.created_at,
            u.id AS user_id, u.name AS user_name, u.email AS user_email
     FROM audit_logs a
     LEFT JOIN users u ON u.id = a.performed_by
     WHERE a.contract_id = $1
     ORDER BY a.created_at DESC`,
    [contractId],
    client
  );
  return result.rows;
}

module.exports = { insertLog, listByContract };
