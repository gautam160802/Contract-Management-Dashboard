const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/database');

async function resetDatabase() {
  await pool.query(`
    TRUNCATE TABLE audit_logs, contract_versions, contract_parties, contracts, users
    RESTART IDENTITY CASCADE
  `);
}

async function signup(overrides = {}) {
  const body = {
    name: 'Test User',
    email: `user-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`,
    password: 'Password1',
    ...overrides,
  };
  const response = await request(app).post('/api/v1/auth/signup').send(body);
  return { response, body };
}

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

async function createContract(token, overrides = {}) {
  const payload = {
    title: 'Master Services Agreement',
    description: 'Services for the year',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    status: 'DRAFT',
    parties: [{ name: 'Acme Corp', email: 'acme@example.com', partyType: 'Client' }],
    ...overrides,
  };
  const response = await request(app).post('/api/v1/contracts').set(auth(token)).send(payload);
  return response;
}

module.exports = { app, request, pool, resetDatabase, signup, auth, createContract };
