function normalizeParties(parties = []) {
  return parties.map((party) => ({
    name: party.name.trim(),
    email: party.email ? party.email.trim().toLowerCase() : null,
    partyType: party.partyType ? party.partyType.trim() : null,
  }));
}

function partySignature(parties) {
  return parties
    .map((party) => `${party.name}|${party.email || ''}|${party.partyType || ''}`)
    .sort()
    .join('||');
}

function toSnapshot(contract, parties) {
  const normalized = parties.map((party) => ({
    name: party.name,
    email: party.email || null,
    partyType: party.partyType || party.party_type || null,
  }));
  return {
    title: contract.title,
    description: contract.description || null,
    startDate: contract.startDate || contract.start_date,
    endDate: contract.endDate || contract.end_date,
    status: contract.status,
    version: contract.version,
    parties: normalized,
  };
}

function buildChanges(before, after) {
  const changes = [];
  ['title', 'description', 'startDate', 'endDate', 'status'].forEach((field) => {
    const oldValue = before[field] ?? null;
    const newValue = after[field] ?? null;
    if (oldValue !== newValue) {
      changes.push({ field, old: oldValue, new: newValue });
    }
  });
  if (partySignature(before.parties) !== partySignature(after.parties)) {
    changes.push({ field: 'parties', old: before.parties, new: after.parties });
  }
  return changes;
}

function presentParty(party) {
  return {
    id: party.id,
    name: party.name,
    email: party.email || null,
    partyType: party.partyType || party.party_type || null,
  };
}

function presentContract(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    startDate: row.start_date,
    endDate: row.end_date,
    status: row.status,
    version: row.version,
    isDeleted: row.is_deleted,
    deletedAt: row.deleted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    creator: row.creator_name
      ? { id: row.created_by, name: row.creator_name, email: row.creator_email }
      : undefined,
    updater: row.updater_name
      ? { id: row.updated_by, name: row.updater_name, email: row.updater_email || null }
      : undefined,
    parties: Array.isArray(row.parties) ? row.parties.map(presentParty) : [],
  };
}

function diffSnapshots(fromSnapshot, toSnapshot) {
  const before = toSnapshotShape(fromSnapshot);
  const after = toSnapshotShape(toSnapshot);
  return buildChanges(before, after);
}

function toSnapshotShape(snapshot) {
  return {
    title: snapshot.title,
    description: snapshot.description || null,
    startDate: snapshot.startDate,
    endDate: snapshot.endDate,
    status: snapshot.status,
    parties: (snapshot.parties || []).map((party) => ({
      name: party.name,
      email: party.email || null,
      partyType: party.partyType || null,
    })),
  };
}

module.exports = {
  normalizeParties,
  toSnapshot,
  buildChanges,
  presentContract,
  diffSnapshots,
};
