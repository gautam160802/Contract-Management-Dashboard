const Redis = require('ioredis');
const env = require('../config/env');
const logger = require('../config/logger');

let client = null;
let unavailableUntil = 0;

function getClient() {
  if (!env.redisEnabled || Date.now() < unavailableUntil) return null;
  if (!client) {
    client = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 1000,
      lazyConnect: true,
    });
    client.on('error', (error) => {
      logger.warn({ err: error.message }, 'Redis error');
    });
  }
  return client;
}

async function readyClient() {
  const redis = getClient();
  if (!redis) return null;
  if (redis.status === 'wait' || redis.status === 'end') {
    try {
      await redis.connect();
    } catch (error) {
      markUnavailable();
      logger.warn({ err: error.message }, 'Redis connection failed');
      return null;
    }
  }
  return redis;
}

function markUnavailable() {
  unavailableUntil = Date.now() + 15000;
}

async function getCache(key) {
  const redis = await readyClient();
  if (!redis) return null;
  try {
    const raw = await redis.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    markUnavailable();
    logger.warn({ err: error.message, key }, 'Cache read failed');
    return null;
  }
}

async function setCache(key, value, ttlSeconds = env.REDIS_TTL_SECONDS) {
  const redis = await readyClient();
  if (!redis) return;
  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch (error) {
    markUnavailable();
    logger.warn({ err: error.message, key }, 'Cache write failed');
  }
}

async function deleteCache(key) {
  const redis = await readyClient();
  if (!redis) return;
  try {
    await redis.del(key);
  } catch (error) {
    markUnavailable();
    logger.warn({ err: error.message, key }, 'Cache delete failed');
  }
}

async function invalidateCache(prefix) {
  const redis = await readyClient();
  if (!redis) return;
  try {
    let cursor = '0';
    do {
      const [next, keys] = await redis.scan(cursor, 'MATCH', `${prefix}*`, 'COUNT', 100);
      cursor = next;
      if (keys.length) await redis.del(...keys);
    } while (cursor !== '0');
  } catch (error) {
    markUnavailable();
    logger.warn({ err: error.message, prefix }, 'Cache invalidation failed');
  }
}

function statsKey(scope) {
  return `dashboard:stats:${scope}`;
}

module.exports = {
  getCache,
  setCache,
  deleteCache,
  invalidateCache,
  statsKey,
};
