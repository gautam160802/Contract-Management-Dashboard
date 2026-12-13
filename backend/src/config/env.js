const path = require('path');
const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  TEST_DATABASE_URL: z.string().min(1).optional(),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default('1h'),
  FRONTEND_ORIGIN: z.string().default('http://localhost:5173'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(8).max(14).default(10),
  ADMIN_NAME: z.string().optional(),
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().optional(),
  SEED_DEMO: z.string().optional(),
  DEMO_USER_NAME: z.string().optional(),
  DEMO_USER_EMAIL: z.string().email().optional(),
  DEMO_USER_PASSWORD: z.string().optional(),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  REDIS_ENABLED: z.string().optional(),
  REDIS_TTL_SECONDS: z.coerce.number().int().positive().default(60),
  EXPORT_MAX_ROWS: z.coerce.number().int().positive().max(20000).default(5000),
  SERVE_FRONTEND: z.string().optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const fields = parsed.error.flatten().fieldErrors;
  console.error('Invalid environment configuration', fields);
  throw new Error('Invalid environment configuration');
}

const env = { ...parsed.data };

if (env.NODE_ENV === 'test') {
  if (!env.TEST_DATABASE_URL) {
    throw new Error('TEST_DATABASE_URL is required when NODE_ENV=test');
  }
  if (env.TEST_DATABASE_URL === env.DATABASE_URL) {
    throw new Error('TEST_DATABASE_URL must be different from DATABASE_URL');
  }
  env.DATABASE_URL = env.TEST_DATABASE_URL;
}

env.redisEnabled = env.NODE_ENV === 'test'
  ? false
  : String(env.REDIS_ENABLED || '').toLowerCase() === 'true';

env.serveFrontend = String(env.SERVE_FRONTEND || '').toLowerCase() === 'true';

module.exports = env;
