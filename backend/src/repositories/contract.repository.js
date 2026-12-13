const { query, pool } = require('../config/database');

const CONTRACT_COLUMNS = `
  c.id, c.title, c.description, c.start_date, c.end_date, c.status,
  c.created_by, c.updated_by, c.version, c.is_deleted, c.deleted_at,
  c.created_at, c.updated_at
`;

async function insertContract(data, client) {
  const result = await query(
    `INSERT INTO contracts
      (title, description, start_date, end_date, status, created_by, updated_by, version)
     VALUES ($1, $2, $3, $4, $5, $6, $6, 1)
     RETURNING id, title, description, start_date, end_date, status, created_by, updated_by,
               version, is_deleted, deleted_at, created_at, updated_at`,
    [data.title, data.description || null, data.startDate, data.endDate, data.status, data.userId],
    client
  );
  return result.rows[0];
}

async function findById(id, client, { forUpdate = false } = {}) {
  const lock = forUpdate ? ' FOR UPDATE' : '';
  const result = await query(
    `SELECT id, title, description, start_date, end_date, status, created_by, updated_by,
            version, is_deleted, deleted_at, created_at, updated_at
     FROM contracts WHERE id = $1${lock}`,
    [id],
    client
  );
  return result.rows[0] || null;
}

async function updateContract(id, data, client) {
  const result = await query(
    `UPDATE contracts
     SET title = $2,
         description = $3,
         start_date = $4,
         end_date = $5,
         status = $6,
         updated_by = $7,
         version = version + 1,
         updated_at = NOW()
     WHERE id = $1 AND version = $8 AND is_deleted = FALSE
     RETURNING id, title, description, start_date, end_date, status, created_by, updated_by,
               version, is_deleted, deleted_at, created_at, updated_at`,
    [id, data.title, data.description, data.startDate, data.endDate, data.status, data.userId, data.expectedVersion],
    client
  );
  return result.rows[0] || null;
}

async function softDelete(id, userId, client) {
  const result = await query(
    `UPDATE contracts
     SET is_deleted = TRUE,
         deleted_at = NOW(),
         updated_by = $2,
         updated_at = NOW()
     WHERE id = $1 AND is_deleted = FALSE
     RETURNING id`,
    [id, userId],
    client
  );
  return result.rowCount > 0;
}

async function statusCounts(ownerId, client) {
  const params = [];
  let where = 'is_deleted = FALSE';
  if (ownerId) {
    params.push(ownerId);
    where += ` AND created_by = $${params.length}`;
  }
  const result = await query(
    `SELECT status, COUNT(*)::int AS count
     FROM contracts
     WHERE ${where}
     GROUP BY status`,
    params,
    client
  );
  return result.rows;
}

async function recentContracts(ownerId, sortColumn, client) {
  const params = [];
  let where = 'c.is_deleted = FALSE';
  if (ownerId) {
    params.push(ownerId);
    where += ` AND c.created_by = $${params.length}`;
  }
  const result = await query(
    `SELECT c.id, c.title, c.status, c.version, c.created_at, c.updated_at
     FROM contracts c
     WHERE ${where}
     ORDER BY ${sortColumn} DESC
     LIMIT 5`,
    params,
    client
  );
  return result.rows;
}

function listFilters(filters) {
  const clauses = ['c.is_deleted = FALSE'];
  const params = [];

  if (filters.ownerId) {
    params.push(filters.ownerId);
    clauses.push(`c.created_by = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    clauses.push(`c.status = $${params.length}`);
  }
  if (filters.search) {
    params.push(`%${filters.search}%`);
    const idx = params.length;
    clauses.push(`(
      c.title ILIKE $${idx} ESCAPE '\\'
      OR EXISTS (
        SELECT 1 FROM contract_parties sp
        WHERE sp.contract_id = c.id AND sp.name ILIKE $${idx} ESCAPE '\\'
      )
    )`);
  }
  if (filters.startDate) {
    params.push(filters.startDate);
    clauses.push(`c.end_date >= $${params.length}`);
  }
  if (filters.endDate) {
    params.push(filters.endDate);
    clauses.push(`c.start_date <= $${params.length}`);
  }

  return { where: clauses.join(' AND '), params };
}

async function listContracts(filters, client) {
  const { where, params } = listFilters(filters);
  const sortColumn = filters.sortColumn;
  const order = filters.order === 'asc' ? 'ASC' : 'DESC';
  const limitIdx = params.length + 1;
  const offsetIdx = params.length + 2;

  const result = await query(
    `SELECT ${CONTRACT_COLUMNS},
            COALESCE(
              json_agg(
                json_build_object(
                  'id', p.id,
                  'name', p.name,
                  'email', p.email,
                  'partyType', p.party_type
                )
                ORDER BY p.created_at
              ) FILTER (WHERE p.id IS NOT NULL),
              '[]'
            ) AS parties,
            creator.name AS creator_name,
            creator.email AS creator_email,
            updater.name AS updater_name
     FROM contracts c
     LEFT JOIN contract_parties p ON p.contract_id = c.id
     LEFT JOIN users creator ON creator.id = c.created_by
     LEFT JOIN users updater ON updater.id = c.updated_by
     WHERE ${where}
     GROUP BY c.id, creator.name, creator.email, updater.name
     ORDER BY ${sortColumn} ${order}
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    [...params, filters.limit, filters.offset],
    client
  );
  return result.rows;
}

async function countContracts(filters, client) {
  const { where, params } = listFilters(filters);
  const result = await query(
    `SELECT COUNT(*)::int AS total FROM contracts c WHERE ${where}`,
    params,
    client
  );
  return result.rows[0].total;
}

async function findDetail(id, client) {
  const result = await query(
    `SELECT ${CONTRACT_COLUMNS},
            COALESCE(
              json_agg(
                json_build_object(
                  'id', p.id,
                  'name', p.name,
                  'email', p.email,
                  'partyType', p.party_type
                )
                ORDER BY p.created_at
              ) FILTER (WHERE p.id IS NOT NULL),
              '[]'
            ) AS parties,
            creator.name AS creator_name,
            creator.email AS creator_email,
            updater.name AS updater_name,
            updater.email AS updater_email
     FROM contracts c
     LEFT JOIN contract_parties p ON p.contract_id = c.id
     LEFT JOIN users creator ON creator.id = c.created_by
     LEFT JOIN users updater ON updater.id = c.updated_by
     WHERE c.id = $1
     GROUP BY c.id, creator.name, creator.email, updater.name, updater.email`,
    [id],
    client
  );
  return result.rows[0] || null;
}

async function forEachExportRow(filters, visit) {
  const { where, params } = listFilters(filters);
  const sortColumn = filters.sortColumn;
  const order = filters.order === 'asc' ? 'ASC' : 'DESC';
  const limitIdx = params.length + 1;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `DECLARE contract_export NO SCROLL CURSOR FOR
       SELECT c.title, c.description, c.status, c.start_date, c.end_date, c.version,
              c.created_at, c.updated_at, creator.email AS creator_email,
              COALESCE(string_agg(p.name, '; ' ORDER BY p.created_at), '') AS party_names
       FROM contracts c
       LEFT JOIN contract_parties p ON p.contract_id = c.id
       LEFT JOIN users creator ON creator.id = c.created_by
       WHERE ${where}
       GROUP BY c.id, creator.email
       ORDER BY ${sortColumn} ${order}
       LIMIT $${limitIdx}`,
      [...params, filters.maxRows]
    );
    while (true) {
      const batch = await client.query('FETCH 100 FROM contract_export');
      if (!batch.rowCount) break;
      for (const row of batch.rows) {
        await visit(row);
      }
    }
    await client.query('CLOSE contract_export');
    await client.query('COMMIT');
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      // The connection is released below even if rollback fails.
    }
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  insertContract,
  findById,
  updateContract,
  softDelete,
  listContracts,
  countContracts,
  findDetail,
  statusCounts,
  recentContracts,
  forEachExportRow,
};
