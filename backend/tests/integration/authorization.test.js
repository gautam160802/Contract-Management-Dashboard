const { request, resetDatabase, signup, auth, createContract, app, pool } = require('../helpers');

beforeEach(async () => {
  await resetDatabase();
});

describe('authorization', () => {
  test('a user can read their own contract and not another user contract', async () => {
    const owner = await signup({ email: 'owner@example.com' });
    const other = await signup({ email: 'other@example.com' });
    const created = await createContract(owner.response.body.data.token);

    const own = await request(app)
      .get(`/api/v1/contracts/${created.body.data.id}`)
      .set(auth(owner.response.body.data.token));
    expect(own.status).toBe(200);

    const hidden = await request(app)
      .get(`/api/v1/contracts/${created.body.data.id}`)
      .set(auth(other.response.body.data.token));
    expect(hidden.status).toBe(404);

    const deniedDelete = await request(app)
      .delete(`/api/v1/contracts/${created.body.data.id}`)
      .set(auth(other.response.body.data.token));
    expect(deniedDelete.status).toBe(404);
  });

  test('an admin can access every contract and dashboard stats are scoped', async () => {
    const owner = await signup({ email: 'maker@example.com' });
    const adminSignup = await signup({ email: 'admin-user@example.com' });
    await pool.query(`UPDATE users SET role = 'ADMIN' WHERE id = $1`, [adminSignup.response.body.data.user.id]);

    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'admin-user@example.com',
      password: 'Password1',
    });
    const adminToken = login.body.data.token;
    expect(login.body.data.user.role).toBe('ADMIN');

    const created = await createContract(owner.response.body.data.token, { title: 'Owned by user' });
    const asAdmin = await request(app)
      .get(`/api/v1/contracts/${created.body.data.id}`)
      .set(auth(adminToken));
    expect(asAdmin.status).toBe(200);

    const userStats = await request(app)
      .get('/api/v1/dashboard/stats')
      .set(auth(owner.response.body.data.token));
    expect(userStats.body.data.total).toBe(1);

    const adminStats = await request(app).get('/api/v1/dashboard/stats').set(auth(adminToken));
    expect(adminStats.body.data.total).toBe(1);

    await createContract(adminToken, { title: 'Admin contract' });
    const userStatsAfter = await request(app)
      .get('/api/v1/dashboard/stats')
      .set(auth(owner.response.body.data.token));
    expect(userStatsAfter.body.data.total).toBe(1);

    const adminStatsAfter = await request(app).get('/api/v1/dashboard/stats').set(auth(adminToken));
    expect(adminStatsAfter.body.data.total).toBe(2);
  });
});
