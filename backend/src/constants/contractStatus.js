const STATUSES = {
  DRAFT: 'DRAFT',
  ACTIVE: 'ACTIVE',
  EXECUTED: 'EXECUTED',
  EXPIRED: 'EXPIRED',
};

const STATUS_LIST = Object.values(STATUSES);

const TRANSITIONS = {
  DRAFT: [STATUSES.ACTIVE],
  ACTIVE: [STATUSES.EXECUTED, STATUSES.EXPIRED],
  EXECUTED: [],
  EXPIRED: [],
};

const CREATABLE_STATUSES = [STATUSES.DRAFT, STATUSES.ACTIVE];

function canTransition(from, to) {
  if (from === to) return true;
  return (TRANSITIONS[from] || []).includes(to);
}

module.exports = {
  STATUSES,
  STATUS_LIST,
  TRANSITIONS,
  CREATABLE_STATUSES,
  canTransition,
};
