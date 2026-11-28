import { RATE_LIMITS } from './constants';

interface RateLimitEntry {
  timestamps: number[];
}

/**
 * In-memory sliding window rate limiter.
 * @remarks Resets on serverless cold start. Not suitable for distributed deployments
 * without an external store (e.g., Redis).
 */
const store = new Map<string, RateLimitEntry>();

/**
 * Checks and enforces rate limiting for a given IP and endpoint type.
 * @param ip - Client IP address
 * @param type - 'plan' or 'general'
 * @returns Object indicating if request is allowed and remaining requests
 */
export function checkRateLimit(
  ip: string,
  type: 'plan' | 'general',
): { allowed: boolean; remaining: number; retryAfterMs: number } {
  const config = RATE_LIMITS[type];
  const now = Date.now();
  const key = `${type}:${ip}`;

  let entry = store.get(key);
  if (!entry) {
    entry = { timestamps: [] };
    store.set(key, entry);
  }

  entry.timestamps = entry.timestamps.filter(t => now - t < config.windowMs);

  if (entry.timestamps.length >= config.maxRequests) {
    const oldestInWindow = entry.timestamps[0];
    const retryAfterMs = oldestInWindow + config.windowMs - now;
    return {
      allowed: false,
      remaining: 0,
      retryAfterMs: Math.max(0, retryAfterMs),
    };
  }

  entry.timestamps.push(now);
  return {
    allowed: true,
    remaining: config.maxRequests - entry.timestamps.length,
    retryAfterMs: 0,
  };
}

/** Clears the rate limit store (for testing). */
export function clearRateLimitStore(): void {
  store.clear();
}
