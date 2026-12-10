const contractRepository = require('../repositories/contract.repository');
const { ROLES } = require('../constants/roles');
const { STATUS_LIST } = require('../constants/contractStatus');

async function getStats(user) {
  const ownerId = user.role === ROLES.ADMIN ? null : user.id;
  const [counts, recentCreated, recentUpdated] = await Promise.all([
    contractRepository.statusCounts(ownerId),
    contractRepository.recentContracts(ownerId, 'c.created_at'),
    contractRepository.recentContracts(ownerId, 'c.updated_at'),
  ]);

  const byStatus = Object.fromEntries(STATUS_LIST.map((status) => [status, 0]));
  counts.forEach((row) => {
    byStatus[row.status] = row.count;
  });
  const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);

  const mapRecent = (row) => ({
    id: row.id,
    title: row.title,
    status: row.status,
    version: row.version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });

  return {
    total,
    draft: byStatus.DRAFT,
    active: byStatus.ACTIVE,
    executed: byStatus.EXECUTED,
    expired: byStatus.EXPIRED,
    recentlyCreated: recentCreated.map(mapRecent),
    recentlyUpdated: recentUpdated.map(mapRecent),
  };
}

module.exports = { getStats };
