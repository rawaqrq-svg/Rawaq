import { describe, expect, it } from 'vitest';
import { formatCardPrice, toCardProduct } from './product-card';

const NOW = new Date('2026-12-11T00:00:00Z');
const variant = (over: Record<string, unknown> = {}) => ({ id: 'v1', sku: 'S1', size: '100ml', price: 3000, compareAt: null, isActive: true, ...over });
const product = (over: Record<string, unknown> = {}) => ({
  id: 'p1', slug: 'p-1', nameAr: 'منتج', nameEn: 'Product', createdAt: new Date('2026-01-01T00:00:00Z'),
  category: { name: 'العناية' }, images: [{ url: 'https://x.test/a.webp', isMain: true }], variants: [variant()], ...over,
});

describe('formatCardPrice', () => {
  it('drops the decimals only for whole dinars', () => {
    expect(formatCardPrice(3000, true)).toBe('3 د.أ');
    expect(formatCardPrice(2750, true)).toBe('2.750 د.أ');
    expect(formatCardPrice(12000, false)).toBe('12 JOD');
  });
});

describe('toCardProduct', () => {
  it('offers direct add to cart for a single variant', () => {
    const card = toCardProduct(product(), { now: NOW });
    expect(card.cartItem).toMatchObject({ variantId: 'v1', sku: 'S1', price: 3000 });
    expect(card.choose).toBeNull();
    expect(card.hasPriceRange).toBe(false);
  });

  it('asks to choose a shade when several variants have shades', () => {
    const card = toCardProduct(product({ variants: [variant({ colorName: 'أحمر' }), variant({ id: 'v2', sku: 'S2', colorName: 'وردي' })] }), { now: NOW });
    expect(card.cartItem).toBeNull();
    expect(card.choose).toBe('shade');
    expect(card.hasPriceRange).toBe(false);
  });

  it('asks to choose a size when variants differ only by size, and flags the price range', () => {
    const card = toCardProduct(product({ variants: [variant({ price: 5000 }), variant({ id: 'v2', size: '50ml', price: 3000 })] }), { now: NOW });
    expect(card.choose).toBe('size');
    expect(card.price).toBe(3000);
    expect(card.hasPriceRange).toBe(true);
  });

  it('ignores inactive variants', () => {
    const card = toCardProduct(product({ variants: [variant(), variant({ id: 'v2', price: 1000, isActive: false })] }), { now: NOW });
    expect(card.price).toBe(3000);
    expect(card.cartItem?.variantId).toBe('v1');
  });

  it('computes the discount only when compareAt is above the price', () => {
    expect(toCardProduct(product({ variants: [variant({ compareAt: 4000 })] }), { now: NOW }).discountPct).toBe(25);
    expect(toCardProduct(product({ variants: [variant({ compareAt: 3000 })] }), { now: NOW }).discountPct).toBe(0);
  });

  it('marks products from the last 30 days as new and ranked ones as best sellers', () => {
    expect(toCardProduct(product({ createdAt: new Date('2026-11-20T00:00:00Z') }), { now: NOW }).isNew).toBe(true);
    expect(toCardProduct(product(), { now: NOW }).isNew).toBe(false);
    expect(toCardProduct(product(), { now: NOW, bestSellerIds: ['p1'] }).isBestSeller).toBe(true);
  });
});
