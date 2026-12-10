const ApiError = require('../utils/ApiError');
const contractRepository = require('../repositories/contract.repository');
const auditRepository = require('../repositories/audit.repository');
const { MESSAGES } = require('../constants/messages');
const { assertOwner } = require('./contract.service');

async function listActivity(user, contractId) {
  const contract = await contractRepository.findById(contractId);
  if (!contract) throw new ApiError(404, MESSAGES.CONTRACT_NOT_FOUND);
  assertOwner(contract, user);
  const rows = await auditRepository.listByContract(contractId);
  return rows.map((row) => ({
    id: row.id,
    action: row.action,
    changes: row.changes,
    createdAt: row.created_at,
    user: row.user_name
      ? { id: row.user_id, name: row.user_name, email: row.user_email }
      : null,
  }));
}

module.exports = { listActivity };
