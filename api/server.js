import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';

import { resolveAndValidateHost } from './ssrfGuard.js';
import { checkMinecraftServer } from './mcPing.js';

const DEFAULT_PORT = 25565;
const MAX_HOST_LENGTH = 253;

const UUID_CACHE_TTL_MS = 10 * 60 * 1000;
const UUID_CACHE_MAX_ENTRIES = 2000;
const MOJANG_TIMEOUT_MS = 4000;
const MAX_USERNAMES_PER_REQUEST = 25;
const LOOKUP_CONCURRENCY = 4;
const USERNAME_PATTERN = /^[a-zA-Z0-9_]{1,16}$/;

/** username (lowercase) -> { name, uuid, found, expiresAt } */
const uuidCache = new Map();

function formatMojangUuid(id) {
  const hex = String(id).toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(hex)) return null;
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function getCachedUuid(key) {
  const entry = uuidCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    uuidCache.delete(key);
    return null;
  }
  return entry;
}

function setCachedUuid(key, value) {
  if (uuidCache.size >= UUID_CACHE_MAX_ENTRIES) {
    const now = Date.now();
    for (const [cacheKey, entry] of uuidCache) {
      if (entry.expiresAt <= now) uuidCache.delete(cacheKey);
    }
    if (uuidCache.size >= UUID_CACHE_MAX_ENTRIES) {
      const oldestKey = uuidCache.keys().next().value;
      if (oldestKey !== undefined) uuidCache.delete(oldestKey);
    }
  }
  uuidCache.set(key, { ...value, expiresAt: Date.now() + UUID_CACHE_TTL_MS });
}

/**
 * Resolves a single username against the Mojang API.
 * Returns null for transient failures (timeout, network error, unexpected status) so they are not cached.
 */
async function fetchMojangProfile(name) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MOJANG_TIMEOUT_MS);

  try {
    const response = await fetch(
      `https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(name)}`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      },
    );

    if (response.status === 204 || response.status === 404) {
      return { name, uuid: null, found: false };
    }

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const uuid = data && typeof data.id === 'string' ? formatMojangUuid(data.id) : null;
    if (!uuid) return null;

    const resolvedName = typeof data.name === 'string' && data.name ? data.name : name;
    return { name: resolvedName, uuid, found: true };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const app = Fastify({ logger: true, trustProxy: true });

await app.register(cors, {
  origin: ['http://localhost:4321', 'https://srvcraft.pro'],
});

await app.register(rateLimit, {
  max: 15,
  timeWindow: '1 minute',
});

app.get('/api/health', async () => ({ ok: true }));

app.get('/api/status', async (request, reply) => {
  const query = request.query ?? {};

  if (typeof query.host !== 'string') {
    return reply.code(400).send({ error: 'Query parameter "host" is required' });
  }

  let host = query.host.trim();
  if (host.endsWith('.')) host = host.slice(0, -1);
  if (!host || host.length > MAX_HOST_LENGTH) {
    return reply.code(400).send({ error: 'Invalid "host" parameter' });
  }

  let port = DEFAULT_PORT;
  if (query.port !== undefined) {
    if (typeof query.port !== 'string' || !/^\d{1,5}$/.test(query.port.trim())) {
      return reply.code(400).send({ error: 'Invalid "port" parameter' });
    }
    port = Number(query.port.trim());
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return reply.code(400).send({ error: 'Invalid "port" parameter' });
    }
  }

  let ip;
  try {
    ip = await resolveAndValidateHost(host);
  } catch (error) {
    return reply.code(400).send({
      error: error instanceof Error ? error.message : 'Blocked private or invalid IP address',
    });
  }

  try {
    const result = await checkMinecraftServer(ip, host, port);
    return reply.code(200).send(result);
  } catch {
    return reply.code(500).send({ error: 'Failed to check server status' });
  }
});

app.post('/api/minecraft/uuids', async (request, reply) => {
  const body = request.body;
  const rawNames = body && typeof body === 'object' ? body.usernames : undefined;

  if (!Array.isArray(rawNames)) {
    return reply.code(400).send({ error: 'Body must contain a "usernames" array' });
  }

  const seen = new Set();
  const usernames = [];
  for (const raw of rawNames) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!USERNAME_PATTERN.test(trimmed)) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    usernames.push(trimmed);
    if (usernames.length >= MAX_USERNAMES_PER_REQUEST) break;
  }

  const results = new Array(usernames.length);
  let cursor = 0;

  async function worker() {
    while (cursor < usernames.length) {
      const index = cursor;
      cursor += 1;
      const input = usernames[index];
      const key = input.toLowerCase();

      const cached = getCachedUuid(key);
      if (cached) {
        results[index] = {
          input,
          name: cached.name,
          uuid: cached.uuid,
          found: cached.found,
        };
        continue;
      }

      const fetched = await fetchMojangProfile(input);
      if (fetched) {
        setCachedUuid(key, fetched);
        results[index] = { input, ...fetched };
      } else {
        results[index] = { input, name: input, uuid: null, found: false };
      }
    }
  }

  const workerCount = Math.min(LOOKUP_CONCURRENCY, usernames.length);
  if (workerCount > 0) {
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
  }

  return reply.code(200).send({ results });
});

const port = Number(process.env.PORT) || 3001;

try {
  await app.listen({ port, host: '0.0.0.0' });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
