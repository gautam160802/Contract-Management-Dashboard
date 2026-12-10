const SORT_FIELDS = {
  createdAt: 'c.created_at',
  updatedAt: 'c.updated_at',
};

function parsePagination(query) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  return { page, limit, offset: (page - 1) * limit };
}

function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, (char) => `\\${char}`);
}

module.exports = { SORT_FIELDS, parsePagination, escapeLike };
