const ApiError = require('../utils/ApiError');
const contractRepository = require('../repositories/contract.repository');
const versionRepository = require('../repositories/version.repository');
const { MESSAGES } = require('../constants/messages');
const { assertOwner } = require('./contract.service');
const { diffSnapshots } = require('../utils/contractMapper');

async function loadAccessible(user, contractId) {
  const contract = await contractRepository.findById(contractId);
  assertOwner(contract, user);
  return contract;
}

function presentVersion(row, { includeSnapshot = false } = {}) {
  const payload = {
    id: row.id,
    versionNumber: row.version_number,
    changeSummary: row.change_summary,
    createdAt: row.created_at,
    changedBy: row.changed_by_name
      ? { id: row.changed_by_id, name: row.changed_by_name, email: row.changed_by_email }
      : null,
  };
  if (includeSnapshot) payload.snapshot = row.snapshot;
  return payload;
}

async function listVersions(user, contractId) {
  await loadAccessible(user, contractId);
  const rows = await versionRepository.listByContract(contractId);
  return rows.map((row) => presentVersion(row));
}

async function getVersion(user, contractId, versionNumber) {
  await loadAccessible(user, contractId);
  const row = await versionRepository.findOne(contractId, versionNumber);
  if (!row) throw new ApiError(404, 'Version not found');
  return presentVersion(row, { includeSnapshot: true });
}

async function compare(user, contractId, fromVersion, toVersion) {
  await loadAccessible(user, contractId);
  const [fromRow, toRow] = await Promise.all([
    versionRepository.findOne(contractId, fromVersion),
    versionRepository.findOne(contractId, toVersion),
  ]);
  if (!fromRow || !toRow) throw new ApiError(404, 'Version not found');
  return {
    from: fromRow.version_number,
    to: toRow.version_number,
    changes: diffSnapshots(fromRow.snapshot, toRow.snapshot),
  };
}

module.exports = { listVersions, getVersion, compare };
