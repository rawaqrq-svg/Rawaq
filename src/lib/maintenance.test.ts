import { describe, expect, it, vi, beforeEach } from 'vitest';

const { findSetting, findSession } = vi.hoisted(() => ({ findSetting: vi.fn(), findSession: vi.fn() }));
vi.mock('./db', () => ({ prisma: { siteSettings: { findUnique: findSetting }, session: { findUnique: findSession } } }));

import { isStorefrontPath, isStoreClosedFor, renderMaintenancePage } from './maintenance';

const liveSession = () => ({
  createdAt: new Date(), lastActivityAt: new Date(), expiresAt: new Date(Date.now() + 60_000),
  employee: { isActive: true, role: { name: 'ADMIN' } },
});

describe('maintenance mode', () => {
  beforeEach(() => {
    findSetting.mockReset();
    findSession.mockReset();
  });

  it('covers customer pages only', () => {
    for (const path of ['/ar', '/en/shop', '/ar/checkout', '/ar/invoice/1', '/invoice/view/abc']) {
      expect(isStorefrontPath(path), path).toBe(true);
    }
    for (const path of ['/admin', '/admin/login', '/delivery/x', '/supplier-portal/t', '/supplier-profile/1', '/verify/report/1', '/arabic']) {
      expect(isStorefrontPath(path), path).toBe(false);
    }
  });

  it('is open when the setting is missing or off', async () => {
    findSetting.mockResolvedValue(null);
    expect(await isStoreClosedFor(undefined, { fresh: true })).toBe(false);
    findSetting.mockResolvedValue({ value: 'false' });
    expect(await isStoreClosedFor(undefined, { fresh: true })).toBe(false);
  });

  it('closes for visitors and forged cookies, stays open for signed-in staff', async () => {
    findSetting.mockResolvedValue({ value: 'true' });
    findSession.mockResolvedValue(null);
    expect(await isStoreClosedFor(undefined, { fresh: true })).toBe(true);
    expect(await isStoreClosedFor('forged', { fresh: true })).toBe(true);
    findSession.mockResolvedValue(liveSession());
    expect(await isStoreClosedFor('real', { fresh: true })).toBe(false);
    findSession.mockResolvedValue({ ...liveSession(), lastActivityAt: new Date(Date.now() - 31 * 60_000) });
    expect(await isStoreClosedFor('idle', { fresh: true })).toBe(true);
  });

  it('keeps the last known state when the database read fails', async () => {
    findSetting.mockResolvedValue({ value: 'true' });
    await isStoreClosedFor(undefined, { fresh: true });
    findSetting.mockRejectedValue(new Error('db down'));
    expect(await isStoreClosedFor(undefined, { fresh: true })).toBe(true);
  });

  it('renders a localized page and sanitizes the WhatsApp number', () => {
    const ar = renderMaintenancePage('ar', '962"><script>');
    expect(ar).toContain('dir="rtl"');
    expect(ar).toContain('https://wa.me/962"');
    expect(ar).not.toContain('<script');
    expect(renderMaintenancePage('en', '962790000000')).toContain('dir="ltr"');
  });
});
