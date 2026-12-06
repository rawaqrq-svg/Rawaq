import { describe, expect, it } from 'vitest';
import nextConfig, { contentSecurityPolicy } from '../../next.config';

describe('security headers', () => {
  it('adds a report-only CSP to public and admin pages without blocking API routes', async () => {
    const rules = await nextConfig.headers!();
    const keys = (rule: { headers: { key: string }[] }) => rule.headers.map((h) => h.key);
    expect(rules.length).toBeGreaterThanOrEqual(2);
    for (const rule of rules) {
      expect(keys(rule)).toContain('Content-Security-Policy-Report-Only');
      expect(keys(rule)).not.toContain('X-XSS-Protection');
      expect(keys(rule)).toContain('Strict-Transport-Security');
    }
    expect(rules.some((r) => r.source.includes('api'))).toBe(true); // api is excluded from the public rule
  });

  it('forbids framing, plugins and foreign base/form targets', () => {
    for (const directive of ["frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"]) {
      expect(contentSecurityPolicy).toContain(directive);
    }
  });

  it('never allows wildcard script sources', () => {
    const script = contentSecurityPolicy.split('; ').find((d) => d.startsWith('script-src'))!;
    expect(script).not.toMatch(/\*|https?:/);
  });
});
