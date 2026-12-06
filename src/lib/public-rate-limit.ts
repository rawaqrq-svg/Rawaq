/**
 * Lightweight in-memory fixed-window rate limiter for cheap, public, read-only
 * endpoints (search, order status). It is deliberately NOT database-backed so
 * that throttling never adds load to Postgres.
 *
 * Limits are per server instance (serverless instances do not share memory), so
 * this is a best-effort brake against hammering and enumeration, not a hard
 * global quota. Use `rateLimit()` from ./rate-limit for security-critical flows.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const MAX_TRACKED_KEYS = 5000;
const buckets = new Map<string, Bucket>();

export interface PublicRateLimitOptions {
  /** Maximum requests allowed per window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

export interface PublicRateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

function prune(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  // Still too large (many distinct active keys): drop the oldest entries.
  if (buckets.size > MAX_TRACKED_KEYS) {
    const excess = buckets.size - MAX_TRACKED_KEYS;
    let removed = 0;
    for (const key of buckets.keys()) {
      buckets.delete(key);
      if (++removed >= excess) break;
    }
  }
}

export function checkPublicRateLimit(
  key: string,
  { limit, windowMs }: PublicRateLimitOptions,
  now: number = Date.now(),
): PublicRateLimitResult {
  if (buckets.size >= MAX_TRACKED_KEYS) prune(now);

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  existing.count += 1;
  if (existing.count > limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, remaining: limit - existing.count, retryAfterSeconds: 0 };
}

/** Best-effort client IP from proxy headers; null when it cannot be determined. */
export function getClientIp(headers: Headers): string | null {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwarded) return forwarded;
  return headers.get('x-real-ip')?.trim() || null;
}

/**
 * Returns a ready-made 429 Response when the caller is over the limit,
 * otherwise null. Requests whose IP is unknown are not throttled (a shared
 * "unknown" bucket would punish unrelated visitors).
 */
export function enforcePublicRateLimit(
  request: Request,
  scope: string,
  options: PublicRateLimitOptions,
): Response | null {
  const ip = getClientIp(request.headers);
  if (!ip) return null;

  const result = checkPublicRateLimit(`${scope}:${ip}`, options);
  if (result.allowed) return null;

  return Response.json(
    { success: false, error: 'عدد الطلبات كبير جداً، حاول مرة أخرى بعد قليل.' },
    {
      status: 429,
      headers: { 'Retry-After': String(result.retryAfterSeconds), 'Cache-Control': 'no-store' },
    },
  );
}

/** Test helper. */
export function resetPublicRateLimitForTests() {
  buckets.clear();
}
