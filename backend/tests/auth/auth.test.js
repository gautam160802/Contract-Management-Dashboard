const jwt = require('jsonwebtoken');
const { request, resetDatabase, signup, auth, app } = require('../helpers');

beforeEach(async () => {
  await resetDatabase();
});

describe('authentication', () => {
  test('signs up a user', async () => {
    const { response } = await signup({ email: 'new@example.com' });
    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.user.email).toBe('new@example.com');
    expect(response.body.data.user.role).toBe('USER');
    expect(response.body.data.token).toBeTruthy();
    expect(response.body.data.user.password).toBeUndefined();
  });

  test('rejects duplicate email', async () => {
    await signup({ email: 'dup@example.com' });
    const { response } = await signup({ email: 'dup@example.com' });
    expect(response.status).toBe(409);
  });

  test('rejects invalid email', async () => {
    const { response } = await signup({ email: 'not-an-email' });
    expect(response.status).toBe(422);
  });

  test('rejects a weak password', async () => {
    const { response } = await signup({ password: 'short' });
    expect(response.status).toBe(422);
  });

  test('does not allow public signup to become ADMIN', async () => {
    const { response } = await signup({ email: 'role@example.com', role: 'ADMIN' });
    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe('USER');
  });

  test('logs in with valid credentials', async () => {
    await signup({ email: 'login@example.com', password: 'Password1' });
    const response = await request(app).post('/api/v1/auth/login').send({
      email: 'login@example.com',
      password: 'Password1',
    });
    expect(response.status).toBe(200);
    expect(response.body.data.token).toBeTruthy();
  });

  test('rejects an incorrect password', async () => {
    await signup({ email: 'badpass@example.com', password: 'Password1' });
    const response = await request(app).post('/api/v1/auth/login').send({
      email: 'badpass@example.com',
      password: 'Password2',
    });
    expect(response.status).toBe(401);
  });

  test('rejects a missing token', async () => {
    const response = await request(app).get('/api/v1/auth/me');
    expect(response.status).toBe(401);
  });

  test('rejects an invalid token', async () => {
    const response = await request(app).get('/api/v1/auth/me').set(auth('not-a-token'));
    expect(response.status).toBe(401);
  });

  test('rejects an expired token', async () => {
    const { response: created } = await signup({ email: 'expired@example.com' });
    const token = jwt.sign(
      { sub: created.body.data.user.id, role: 'USER' },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const response = await request(app).get('/api/v1/auth/me').set(auth(token));
    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/expired/i);
  });
});
