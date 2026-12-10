const { query } = require('../config/database');

async function insertVersion({ contractId, versionNumber, snapshot, changedBy, changeSummary }, client) {
  const result = await query(
    `INSERT INTO contract_versions
      (contract_id, version_number, snapshot, changed_by, change_summary)
     VALUES ($1, $2, $3::jsonb, $4, $5)
     RETURNING id, contract_id, version_number, snapshot, changed_by, change_summary, created_at`,
    [contractId, versionNumber, JSON.stringify(snapshot), changedBy, changeSummary],
    client
  );
  return result.rows[0];
}

async function listByContract(contractId, client) {
  const result = await query(
    `SELECT v.id, v.version_number, v.change_summary, v.created_at,
            u.id AS changed_by_id, u.name AS changed_by_name, u.email AS changed_by_email
     FROM contract_versions v
     LEFT JOIN users u ON u.id = v.changed_by
     WHERE v.contract_id = $1
     ORDER BY v.version_number DESC`,
    [contractId],
    client
  );
  return result.rows;
}

async function findOne(contractId, versionNumber, client) {
  const result = await query(
    `SELECT v.id, v.contract_id, v.version_number, v.snapshot, v.change_summary, v.created_at,
            u.id AS changed_by_id, u.name AS changed_by_name, u.email AS changed_by_email
     FROM contract_versions v
     LEFT JOIN users u ON u.id = v.changed_by
     WHERE v.contract_id = $1 AND v.version_number = $2`,
    [contractId, versionNumber],
    client
  );
  return result.rows[0] || null;
}

module.exports = { insertVersion, listByContract, findOne };
