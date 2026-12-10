const { query } = require('../config/database');

async function insertParties(contractId, parties, client) {
  if (!parties.length) return [];
  const values = [];
  const params = [];
  parties.forEach((party, index) => {
    const base = index * 4;
    values.push(`($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4})`);
    params.push(contractId, party.name, party.email || null, party.partyType || null);
  });
  const result = await query(
    `INSERT INTO contract_parties (contract_id, name, email, party_type)
     VALUES ${values.join(', ')}
     RETURNING id, name, email, party_type, created_at`,
    params,
    client
  );
  return result.rows;
}

async function deleteByContract(contractId, client) {
  await query('DELETE FROM contract_parties WHERE contract_id = $1', [contractId], client);
}

async function listByContract(contractId, client) {
  const result = await query(
    `SELECT id, name, email, party_type, created_at
     FROM contract_parties
     WHERE contract_id = $1
     ORDER BY created_at`,
    [contractId],
    client
  );
  return result.rows;
}

module.exports = { insertParties, deleteByContract, listByContract };
