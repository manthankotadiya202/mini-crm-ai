/**
 * Fixed-window rate limiter kept in memory.
 * Good enough for a single instance; swap for Redis/Upstash when running several instances.
 */
export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return {
    check(key: string, now = Date.now()): { allowed: boolean; retryAfterMs: number } {
      const entry = hits.get(key);
      if (!entry || entry.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + windowMs });
        return { allowed: true, retryAfterMs: 0 };
      }
      entry.count += 1;
      const allowed = entry.count <= limit;
      return { allowed, retryAfterMs: allowed ? 0 : entry.resetAt - now };
    },
    reset(key: string) {
      hits.delete(key);
    },
  };
}
