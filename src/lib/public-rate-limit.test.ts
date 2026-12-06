import { beforeEach, describe, expect, it } from 'vitest';
import {
  checkPublicRateLimit,
  enforcePublicRateLimit,
  getClientIp,
  resetPublicRateLimitForTests,
} from './public-rate-limit';

beforeEach(() => resetPublicRateLimitForTests());

describe('checkPublicRateLimit', () => {
  const opts = { limit: 3, windowMs: 1000 };

  it('allows up to the limit then blocks with a Retry-After', () => {
    for (let i = 0; i < 3; i++) expect(checkPublicRateLimit('k', opts, 0).allowed).toBe(true);
    const blocked = checkPublicRateLimit('k', opts, 100);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(1);
  });

  it('reports the remaining budget', () => {
    expect(checkPublicRateLimit('k', opts, 0).remaining).toBe(2);
    expect(checkPublicRateLimit('k', opts, 0).remaining).toBe(1);
    expect(checkPublicRateLimit('k', opts, 0).remaining).toBe(0);
  });

  it('starts a fresh window once the previous one expired', () => {
    for (let i = 0; i < 4; i++) checkPublicRateLimit('k', opts, 0);
    expect(checkPublicRateLimit('k', opts, 1000).allowed).toBe(true);
  });

  it('tracks keys independently', () => {
    for (let i = 0; i < 4; i++) checkPublicRateLimit('a', opts, 0);
    expect(checkPublicRateLimit('a', opts, 0).allowed).toBe(false);
    expect(checkPublicRateLimit('b', opts, 0).allowed).toBe(true);
  });
});

describe('getClientIp', () => {
  it('uses the first x-forwarded-for entry', () => {
    expect(getClientIp(new Headers({ 'x-forwarded-for': '1.2.3.4, 10.0.0.1' }))).toBe('1.2.3.4');
  });
  it('falls back to x-real-ip, then null', () => {
    expect(getClientIp(new Headers({ 'x-real-ip': '5.6.7.8' }))).toBe('5.6.7.8');
    expect(getClientIp(new Headers())).toBeNull();
  });
});

describe('enforcePublicRateLimit', () => {
  const req = (ip?: string) =>
    new Request('http://localhost/x', { headers: ip ? { 'x-forwarded-for': ip } : {} });

  it('returns a 429 response with Retry-After once exceeded', async () => {
    const opts = { limit: 2, windowMs: 60_000 };
    expect(enforcePublicRateLimit(req('9.9.9.9'), 's', opts)).toBeNull();
    expect(enforcePublicRateLimit(req('9.9.9.9'), 's', opts)).toBeNull();
    const res = enforcePublicRateLimit(req('9.9.9.9'), 's', opts);
    expect(res?.status).toBe(429);
    expect(Number(res?.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect((await res!.json()).success).toBe(false);
  });

  it('does not throttle requests with an unknown IP', () => {
    for (let i = 0; i < 10; i++) {
      expect(enforcePublicRateLimit(req(), 's', { limit: 1, windowMs: 60_000 })).toBeNull();
    }
  });

  it('scopes limits per endpoint', () => {
    const opts = { limit: 1, windowMs: 60_000 };
    expect(enforcePublicRateLimit(req('7.7.7.7'), 'search', opts)).toBeNull();
    expect(enforcePublicRateLimit(req('7.7.7.7'), 'order-status', opts)).toBeNull();
    expect(enforcePublicRateLimit(req('7.7.7.7'), 'search', opts)?.status).toBe(429);
  });
});
