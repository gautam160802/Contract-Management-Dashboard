const { withTransaction } = require('../config/database');
const ApiError = require('../utils/ApiError');
const contractRepository = require('../repositories/contract.repository');
const partyRepository = require('../repositories/party.repository');
const versionRepository = require('../repositories/version.repository');
const auditRepository = require('../repositories/audit.repository');
const { canTransition } = require('../constants/contractStatus');
const { MESSAGES } = require('../constants/messages');
const { ROLES } = require('../constants/roles');
const { SORT_FIELDS, parsePagination, escapeLike } = require('../utils/pagination');
const {
  normalizeParties,
  toSnapshot,
  buildChanges,
  presentContract,
} = require('../utils/contractMapper');

function assertOwner(contract, user) {
  if (!contract || contract.is_deleted) {
    throw new ApiError(404, MESSAGES.CONTRACT_NOT_FOUND);
  }
  if (user.role !== ROLES.ADMIN && contract.created_by !== user.id) {
    throw new ApiError(404, MESSAGES.CONTRACT_NOT_FOUND);
  }
}

async function create(user, input) {
  const parties = normalizeParties(input.parties || []);
  return withTransaction(async (client) => {
    const contract = await contractRepository.insertContract({
      title: input.title,
      description: input.description || null,
      startDate: input.startDate,
      endDate: input.endDate,
      status: input.status || 'DRAFT',
      userId: user.id,
    }, client);

    const storedParties = await partyRepository.insertParties(contract.id, parties, client);
    const snapshot = toSnapshot(contract, storedParties);
    await versionRepository.insertVersion({
      contractId: contract.id,
      versionNumber: 1,
      snapshot,
      changedBy: user.id,
      changeSummary: 'Initial version',
    }, client);
    await auditRepository.insertLog({
      contractId: contract.id,
      performedBy: user.id,
      action: 'CREATED',
      changes: [{ field: 'contract', old: null, new: snapshot }],
    }, client);

    const detail = await contractRepository.findDetail(contract.id, client);
    return presentContract(detail);
  });
}

async function list(user, query) {
  const { page, limit, offset } = parsePagination(query);
  const sortColumn = SORT_FIELDS[query.sortBy] || SORT_FIELDS.createdAt;
  const filters = {
    ownerId: user.role === ROLES.ADMIN ? null : user.id,
    status: query.status,
    search: query.search ? escapeLike(query.search) : undefined,
    startDate: query.startDate,
    endDate: query.endDate,
    sortColumn,
    order: query.order || 'desc',
    limit,
    offset,
  };

  const [rows, total] = await Promise.all([
    contractRepository.listContracts(filters),
    contractRepository.countContracts(filters),
  ]);

  return {
    data: rows.map(presentContract),
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

async function getById(user, id) {
  const row = await contractRepository.findDetail(id);
  if (!row) throw new ApiError(404, MESSAGES.CONTRACT_NOT_FOUND);
  assertOwner(row, user);
  return presentContract(row);
}

async function update(user, id, input) {
  return withTransaction(async (client) => {
    const current = await contractRepository.findById(id, client, { forUpdate: true });
    assertOwner(current, user);
    if (current.version !== input.expectedVersion) {
      throw new ApiError(409, MESSAGES.CONFLICT);
    }

    const existingParties = await partyRepository.listByContract(id, client);
    const before = toSnapshot(current, existingParties);
    const next = {
      title: input.title ?? before.title,
      description: input.description !== undefined ? (input.description || null) : before.description,
      startDate: input.startDate ?? before.startDate,
      endDate: input.endDate ?? before.endDate,
      status: input.status ?? before.status,
      parties: input.parties ? normalizeParties(input.parties) : before.parties,
    };

    if (next.endDate < next.startDate) {
      throw new ApiError(422, MESSAGES.VALIDATION_FAILED, [{
        path: 'body.endDate',
        message: 'End date must not be earlier than start date',
      }]);
    }
    if (!canTransition(before.status, next.status)) {
      throw new ApiError(400, MESSAGES.INVALID_TRANSITION);
    }

    const changes = buildChanges(before, next);
    if (changes.length === 0) {
      const detail = await contractRepository.findDetail(id, client);
      return { contract: presentContract(detail), unchanged: true };
    }

    const updated = await contractRepository.updateContract(id, {
      title: next.title,
      description: next.description,
      startDate: next.startDate,
      endDate: next.endDate,
      status: next.status,
      userId: user.id,
      expectedVersion: input.expectedVersion,
    }, client);
    if (!updated) throw new ApiError(409, MESSAGES.CONFLICT);

    await partyRepository.deleteByContract(id, client);
    await partyRepository.insertParties(id, next.parties, client);

    const after = toSnapshot(updated, next.parties);
    const summary = changes.map((change) => change.field).join(', ');
    await versionRepository.insertVersion({
      contractId: id,
      versionNumber: updated.version,
      snapshot: after,
      changedBy: user.id,
      changeSummary: `Updated ${summary}`,
    }, client);

    const onlyStatus = changes.length === 1 && changes[0].field === 'status';
    await auditRepository.insertLog({
      contractId: id,
      performedBy: user.id,
      action: onlyStatus ? 'STATUS_CHANGED' : 'UPDATED',
      changes,
    }, client);

    const detail = await contractRepository.findDetail(id, client);
    return { contract: presentContract(detail), unchanged: false };
  });
}

async function remove(user, id) {
  return withTransaction(async (client) => {
    const current = await contractRepository.findById(id, client, { forUpdate: true });
    assertOwner(current, user);
    const deleted = await contractRepository.softDelete(id, user.id, client);
    if (!deleted) throw new ApiError(404, MESSAGES.CONTRACT_NOT_FOUND);
    await auditRepository.insertLog({
      contractId: id,
      performedBy: user.id,
      action: 'DELETED',
      changes: [{ field: 'isDeleted', old: false, new: true }],
    }, client);
  });
}

module.exports = { create, list, getById, update, remove, assertOwner };
