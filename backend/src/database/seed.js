const bcrypt = require('bcrypt');
const env = require('../config/env');
const { pool } = require('../config/database');
const userRepository = require('../repositories/user.repository');
const contractService = require('../services/contract.service');

async function ensureUser({ name, email, password, role }) {
  const existing = await userRepository.findByEmail(email);
  if (existing) return existing;
  const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  return userRepository.createUser({ name, email, passwordHash, role });
}

async function seed() {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD || !env.ADMIN_NAME) {
    throw new Error('ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD are required to seed');
  }

  const admin = await ensureUser({
    name: env.ADMIN_NAME,
    email: env.ADMIN_EMAIL.toLowerCase(),
    password: env.ADMIN_PASSWORD,
    role: 'ADMIN',
  });
  console.log(`Admin ready: ${admin.email}`);

  const demoEnabled = String(env.SEED_DEMO).toLowerCase() === 'true';
  if (demoEnabled && env.DEMO_USER_EMAIL && env.DEMO_USER_PASSWORD && env.DEMO_USER_NAME) {
    const demo = await ensureUser({
      name: env.DEMO_USER_NAME,
      email: env.DEMO_USER_EMAIL.toLowerCase(),
      password: env.DEMO_USER_PASSWORD,
      role: 'USER',
    });

    const existing = await pool.query(
      'SELECT COUNT(*)::int AS count FROM contracts WHERE created_by = $1',
      [demo.id]
    );
    if (existing.rows[0].count === 0) {
      const samples = [
        {
          title: 'Software Maintenance Agreement',
          description: 'Annual support and maintenance for the internal billing platform.',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
          status: 'ACTIVE',
          parties: [
            { name: 'Northwind Labs', email: 'ops@northwind.example', partyType: 'Vendor' },
            { name: 'Acme Procurement', email: 'buy@acme.example', partyType: 'Client' },
          ],
        },
        {
          title: 'Office Lease Draft',
          description: 'Draft lease for the west wing workspace.',
          startDate: '2026-03-01',
          endDate: '2027-02-28',
          status: 'DRAFT',
          parties: [{ name: 'Harbor Properties', email: 'lease@harbor.example', partyType: 'Vendor' }],
        },
        {
          title: 'Consulting Statement of Work',
          description: 'Completed discovery engagement.',
          startDate: '2025-06-01',
          endDate: '2025-09-30',
          status: 'ACTIVE',
          parties: [{ name: 'Brightpath Consulting', email: 'hello@brightpath.example', partyType: 'Vendor' }],
        },
      ];

      const user = { id: demo.id, role: 'USER' };
      const created = [];
      for (const sample of samples) {
        created.push(await contractService.create(user, sample));
      }
      await contractService.update(user, created[2].id, {
        expectedVersion: 1,
        status: 'EXECUTED',
      });
      console.log(`Demo user ready: ${demo.email} with sample contracts`);
    } else {
      console.log(`Demo user already has contracts: ${demo.email}`);
    }
  }

  await pool.end();
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
