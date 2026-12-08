import { describe, expect, it, vi, beforeEach } from 'vitest';

const { findSetting } = vi.hoisted(() => ({ findSetting: vi.fn() }));
vi.mock('./db', () => ({ prisma: { siteSettings: { findUnique: findSetting } } }));
vi.mock('../utils/supabase/middleware', () => ({ updateSession: vi.fn() }));

import { NextRequest } from 'next/server';
import proxy from '../proxy';
import { isMaintenanceEnabled, isStorefrontPath, renderMaintenancePage } from './maintenance';

describe('maintenance mode', () => {
  beforeEach(() => {
    findSetting.mockReset();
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
    expect(await isMaintenanceEnabled({ fresh: true })).toBe(false);
    findSetting.mockResolvedValue({ value: 'false' });
    expect(await isMaintenanceEnabled({ fresh: true })).toBe(false);
  });

  it('shows the apology to everyone, including a browser with a staff session', async () => {
    findSetting.mockResolvedValue({ value: 'true' });
    await isMaintenanceEnabled({ fresh: true });
    const response = await proxy(new NextRequest('http://localhost/ar', { headers: { cookie: 'makeup_session=staff' } }));
    expect(response.status).toBe(503);
    expect(await response.text()).toContain('رَواق قيد التجديد');
  });

  it('keeps the last known state when the database read fails', async () => {
    findSetting.mockResolvedValue({ value: 'true' });
    await isMaintenanceEnabled({ fresh: true });
    findSetting.mockRejectedValue(new Error('db down'));
    expect(await isMaintenanceEnabled({ fresh: true })).toBe(true);
  });

  it('renders a localized page and sanitizes the WhatsApp number', () => {
    const ar = renderMaintenancePage('ar', '962"><script>');
    expect(ar).toContain('dir="rtl"');
    expect(ar).toContain('https://wa.me/962"');
    expect(ar).not.toContain('<script');
    expect(renderMaintenancePage('en', '962790000000')).toContain('dir="ltr"');
  });
});
