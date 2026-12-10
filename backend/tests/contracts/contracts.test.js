const { request, resetDatabase, signup, auth, createContract, app } = require('../helpers');

beforeEach(async () => {
  await resetDatabase();
});

async function userToken() {
  const { response } = await signup({ email: `owner-${Date.now()}@example.com` });
  return response.body.data.token;
}

describe('contracts', () => {
  test('creates a contract with multiple parties', async () => {
    const token = await userToken();
    const response = await createContract(token, {
      parties: [
        { name: 'Acme Corp', email: 'a@acme.example', partyType: 'Client' },
        { name: 'Vendor Co', email: 'v@vendor.example', partyType: 'Vendor' },
      ],
    });
    expect(response.status).toBe(201);
    expect(response.body.data.version).toBe(1);
    expect(response.body.data.parties).toHaveLength(2);
  });

  test('rejects a missing title', async () => {
    const token = await userToken();
    const response = await request(app).post('/api/v1/contracts').set(auth(token)).send({
      description: 'No title',
      startDate: '2026-01-01',
      endDate: '2026-02-01',
    });
    expect(response.status).toBe(422);
  });

  test('rejects an invalid date range', async () => {
    const token = await userToken();
    const response = await createContract(token, { startDate: '2026-05-01', endDate: '2026-01-01' });
    expect(response.status).toBe(422);
  });

  test('lists, searches, filters, sorts, and paginates', async () => {
    const token = await userToken();
    await createContract(token, {
      title: 'Software License',
      status: 'ACTIVE',
      startDate: '2026-01-01',
      endDate: '2026-06-30',
      parties: [{ name: 'Orbit Systems', email: 'o@orbit.example', partyType: 'Vendor' }],
    });
    await createContract(token, {
      title: 'Facilities Draft',
      status: 'DRAFT',
      startDate: '2026-07-01',
      endDate: '2026-12-31',
      parties: [{ name: 'Plain Partners', email: 'p@plain.example', partyType: 'Client' }],
    });

    const byTitle = await request(app).get('/api/v1/contracts').query({ search: 'software' }).set(auth(token));
    expect(byTitle.body.data).toHaveLength(1);
    expect(byTitle.body.data[0].title).toBe('Software License');

    const byParty = await request(app).get('/api/v1/contracts').query({ search: 'orbit' }).set(auth(token));
    expect(byParty.body.data).toHaveLength(1);

    const byStatus = await request(app).get('/api/v1/contracts').query({ status: 'DRAFT' }).set(auth(token));
    expect(byStatus.body.data).toHaveLength(1);

    const byDate = await request(app).get('/api/v1/contracts').query({
      startDate: '2026-07-01',
      endDate: '2026-12-31',
    }).set(auth(token));
    expect(byDate.body.data.map((item) => item.title)).toContain('Facilities Draft');
    expect(byDate.body.data.map((item) => item.title)).not.toContain('Software License');

    const page = await request(app).get('/api/v1/contracts').query({
      page: 2,
      limit: 1,
      sortBy: 'createdAt',
      order: 'asc',
    }).set(auth(token));
    expect(page.body.pagination.total).toBe(2);
    expect(page.body.pagination.totalPages).toBe(2);
    expect(page.body.data).toHaveLength(1);

    const sorted = await request(app).get('/api/v1/contracts').query({
      sortBy: 'updatedAt',
      order: 'desc',
    }).set(auth(token));
    expect(sorted.status).toBe(200);
    expect(sorted.body.data.length).toBe(2);
  });

  test('returns contract details', async () => {
    const token = await userToken();
    const created = await createContract(token);
    const response = await request(app).get(`/api/v1/contracts/${created.body.data.id}`).set(auth(token));
    expect(response.status).toBe(200);
    expect(response.body.data.creator.email).toBeTruthy();
    expect(response.body.data.version).toBe(1);
  });

  test('updates a contract and rejects an invalid status transition', async () => {
    const token = await userToken();
    const created = await createContract(token);
    const id = created.body.data.id;

    const updated = await request(app).patch(`/api/v1/contracts/${id}`).set(auth(token)).send({
      expectedVersion: 1,
      title: 'Renamed Agreement',
      status: 'ACTIVE',
    });
    expect(updated.status).toBe(200);
    expect(updated.body.data.version).toBe(2);
    expect(updated.body.data.status).toBe('ACTIVE');

    const invalid = await request(app).patch(`/api/v1/contracts/${id}`).set(auth(token)).send({
      expectedVersion: 2,
      status: 'DRAFT',
    });
    expect(invalid.status).toBe(400);
  });

  test('soft deletes a contract and hides it from listings', async () => {
    const token = await userToken();
    const created = await createContract(token);
    const id = created.body.data.id;
    const deleted = await request(app).delete(`/api/v1/contracts/${id}`).set(auth(token));
    expect(deleted.status).toBe(200);
    const list = await request(app).get('/api/v1/contracts').set(auth(token));
    expect(list.body.data).toHaveLength(0);
    const detail = await request(app).get(`/api/v1/contracts/${id}`).set(auth(token));
    expect(detail.status).toBe(404);
  });
});

describe('versions and concurrency', () => {
  test('stores the initial snapshot and a snapshot after a real update', async () => {
    const token = await userToken();
    const created = await createContract(token);
    const id = created.body.data.id;

    const initial = await request(app).get(`/api/v1/contracts/${id}/versions`).set(auth(token));
    expect(initial.body.data).toHaveLength(1);
    expect(initial.body.data[0].versionNumber).toBe(1);

    const same = await request(app).patch(`/api/v1/contracts/${id}`).set(auth(token)).send({
      expectedVersion: 1,
      title: 'Master Services Agreement',
    });
    expect(same.status).toBe(200);
    expect(same.body.data.version).toBe(1);

    await request(app).patch(`/api/v1/contracts/${id}`).set(auth(token)).send({
      expectedVersion: 1,
      description: 'Updated scope',
    });

    const versions = await request(app).get(`/api/v1/contracts/${id}/versions`).set(auth(token));
    expect(versions.body.data.map((item) => item.versionNumber)).toEqual([2, 1]);

    const oldVersion = await request(app).get(`/api/v1/contracts/${id}/versions/1`).set(auth(token));
    expect(oldVersion.body.data.snapshot.description).toBe('Services for the year');

    const comparison = await request(app).get(`/api/v1/contracts/${id}/versions/compare`).query({ from: 1, to: 2 }).set(auth(token));
    expect(comparison.body.data.changes.some((change) => change.field === 'description')).toBe(true);
  });

  test('returns 409 when the expected version is stale', async () => {
    const token = await userToken();
    const created = await createContract(token);
    const id = created.body.data.id;
    await request(app).patch(`/api/v1/contracts/${id}`).set(auth(token)).send({
      expectedVersion: 1,
      title: 'First write',
    });
    const conflict = await request(app).patch(`/api/v1/contracts/${id}`).set(auth(token)).send({
      expectedVersion: 1,
      title: 'Stale write',
    });
    expect(conflict.status).toBe(409);
  });

  test('records an activity timeline', async () => {
    const token = await userToken();
    const created = await createContract(token);
    const id = created.body.data.id;
    await request(app).patch(`/api/v1/contracts/${id}`).set(auth(token)).send({
      expectedVersion: 1,
      status: 'ACTIVE',
    });
    const activity = await request(app).get(`/api/v1/contracts/${id}/activity`).set(auth(token));
    expect(activity.body.data.map((event) => event.action)).toEqual(['STATUS_CHANGED', 'CREATED']);
  });
});
