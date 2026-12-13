const { request, resetDatabase, signup, auth, createContract, app } = require('../helpers');

beforeEach(async () => {
  await resetDatabase();
});

describe('csv export', () => {
  test('exports only the caller contracts and escapes spreadsheet values', async () => {
    const owner = await signup({ email: 'exporter@example.com' });
    const other = await signup({ email: 'hidden@example.com' });
    const token = owner.response.body.data.token;

    await createContract(token, {
      title: '=SUM(A1)',
      description: 'Line one, "quoted"',
      parties: [{ name: 'Orbit Systems', email: 'o@orbit.example', partyType: 'Vendor' }],
    });
    await createContract(other.response.body.data.token, { title: 'Private contract' });

    const response = await request(app)
      .get('/api/v1/contracts/export')
      .query({ search: 'sum', status: 'DRAFT' })
      .set(auth(token));

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/text\/csv/);
    expect(response.headers['content-disposition']).toMatch(/attachment/);
    expect(response.text).toContain("'=SUM(A1)");
    expect(response.text).toContain('"Line one, ""quoted"""');
    expect(response.text).toContain('Orbit Systems');
    expect(response.text).not.toContain('Private contract');
  });

  test('requires authentication', async () => {
    const response = await request(app).get('/api/v1/contracts/export');
    expect(response.status).toBe(401);
  });
});
