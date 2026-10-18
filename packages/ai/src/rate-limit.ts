export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  /** Epoch ms when the oldest request in the window expires. */
  resetAt: number;
}

export interface RateLimiter {
  check(key: string): RateLimitResult;
  reset(): void;
}

/**
 * Sliding-window rate limiter held in memory.
 *
 * Limitation (documented in each README): on Vercel each serverless instance
 * has its own memory, so this is a per-instance limit — enough to stop casual
 * abuse of a demo. Swap for Upstash/Vercel KV for a global limit.
 */
export function createRateLimiter({
  limit,
  windowMs,
  now = Date.now,
  maxKeys = 10_000,
}: {
  limit: number;
  windowMs: number;
  now?: () => number;
  maxKeys?: number;
}): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    check(key) {
      const t = now();
      const windowStart = t - windowMs;
      const recent = (hits.get(key) ?? []).filter((ts) => ts > windowStart);
      const ok = recent.length < limit;
      if (ok) recent.push(t);
      // Re-insert to keep Map ordering ≈ LRU, then evict to bound memory.
      hits.delete(key);
      hits.set(key, recent);
      if (hits.size > maxKeys) {
        const oldest = hits.keys().next().value;
        if (oldest !== undefined) hits.delete(oldest);
      }
      return { ok, remaining: Math.max(0, limit - recent.length), resetAt: (recent[0] ?? t) + windowMs };
    },
    reset() {
      hits.clear();
    },
  };
}
