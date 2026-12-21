import { Redis } from "@upstash/redis";

let redis: Redis | null = null;
function getRedis(): Redis | null {
  if (redis) return redis;
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    redis = Redis.fromEnv();
  }
  return redis;
}

const memory = new Map<string, { value: unknown; expires: number }>();

/** Get-or-set cache backed by Upstash Redis, falling back to in-process memory. */
export async function cached<T>(key: string, ttlSeconds: number, fn: () => Promise<T>): Promise<T> {
  const r = getRedis();
  if (r) {
    try {
      const hit = await r.get<T>(key);
      if (hit !== null && hit !== undefined) return hit;
    } catch (e) {
      console.warn("[cache] redis get failed", e);
    }
  } else {
    const hit = memory.get(key);
    if (hit && hit.expires > Date.now()) return hit.value as T;
  }

  const value = await fn();
  if (value === null || value === undefined) return value;
  if (r) {
    try {
      await r.set(key, value, { ex: ttlSeconds });
    } catch (e) {
      console.warn("[cache] redis set failed", e);
    }
  } else {
    memory.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
    if (memory.size > 1000) {
      const first = memory.keys().next().value;
      if (first) memory.delete(first);
    }
  }
  return value;
}

export function getRedisClient() {
  return getRedis();
}
