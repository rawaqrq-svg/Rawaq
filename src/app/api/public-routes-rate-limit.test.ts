import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  orderFind: vi.fn(),
  productFind: vi.fn(),
  categoryFind: vi.fn(),
}));

vi.mock('@/lib/db', () => ({
  prisma: {
    order: { findUnique: mocks.orderFind },
    product: { findMany: mocks.productFind },
    category: { findMany: mocks.categoryFind },
  },
}));

import { GET as getOrderStatus } from './order-status/[reference]/route';
import { GET as getSearch } from './search/route';
import { resetPublicRateLimitForTests } from '@/lib/public-rate-limit';

const from = (ip: string) => ({ 'x-forwarded-for': ip });

beforeEach(() => {
  vi.resetAllMocks();
  resetPublicRateLimitForTests();
  mocks.orderFind.mockResolvedValue({ status: 'PENDING', fulfillmentStatus: 'NEW' });
  mocks.productFind.mockResolvedValue([]);
  mocks.categoryFind.mockResolvedValue([]);
});

describe('GET /api/order-status/[reference]', () => {
  const call = (ip: string) =>
    getOrderStatus(new Request('http://localhost/api/order-status/ORD-AAAA1111', { headers: from(ip) }), {
      params: Promise.resolve({ reference: 'ORD-AAAA1111' }),
    });

  it('serves normal traffic and then answers 429 without querying the database', async () => {
    for (let i = 0; i < 30; i++) expect((await call('1.1.1.1')).status).toBe(200);
    mocks.orderFind.mockClear();
    const blocked = await call('1.1.1.1');
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toBeTruthy();
    expect(mocks.orderFind).not.toHaveBeenCalled();
  });

  it('does not let one visitor exhaust another visitor’s budget', async () => {
    for (let i = 0; i < 31; i++) await call('2.2.2.2');
    expect((await call('3.3.3.3')).status).toBe(200);
  });
});

describe('GET /api/search', () => {
  const call = (ip: string) =>
    getSearch(new Request('http://localhost/api/search?q=rose', { headers: from(ip) }) as never);

  it('allows 60 requests per minute per IP, then 429', async () => {
    for (let i = 0; i < 60; i++) expect((await call('4.4.4.4')).status).toBe(200);
    expect((await call('4.4.4.4')).status).toBe(429);
  });
});
