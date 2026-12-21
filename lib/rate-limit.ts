import { Ratelimit } from "@upstash/ratelimit";
import { getRedisClient } from "./cache";

const limiters = new Map<string, Ratelimit>();
const memoryHits = new Map<string, number[]>();

/** Sliding-window rate limit. Uses Upstash when configured, otherwise in-memory. */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<{ success: boolean; remaining: number }> {
  const redis = getRedisClient();
  if (redis) {
    const id = `${limit}:${windowSec}`;
    let rl = limiters.get(id);
    if (!rl) {
      rl = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(limit, `${windowSec} s`), prefix: "placeu:rl" });
      limiters.set(id, rl);
    }
    try {
      const res = await rl.limit(key);
      return { success: res.success, remaining: res.remaining };
    } catch (e) {
      console.warn("[rate-limit] upstash failed, allowing request", e);
      return { success: true, remaining: limit };
    }
  }
  const now = Date.now();
  const hits = (memoryHits.get(key) ?? []).filter((t) => now - t < windowSec * 1000);
  if (hits.length >= limit) {
    memoryHits.set(key, hits);
    return { success: false, remaining: 0 };
  }
  hits.push(now);
  memoryHits.set(key, hits);
  return { success: true, remaining: limit - hits.length };
}
