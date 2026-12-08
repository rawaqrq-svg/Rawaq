import { describe, expect, it } from 'vitest';
import { getVariantPricing } from './product-pricing';

const offer = (unitCost: number, bps = 0, active = true, supplierActive = true) =>
  ({ unitCost, supplierProfitShareBps: bps, isActive: active, supplier: { isActive: supplierActive } });

describe('getVariantPricing', () => {
  it('subtracts cost and the supplier share from the sale price', () => {
    expect(getVariantPricing({ price: 10000, inventorySource: 'SUPPLIER', supplierOffers: [offer(6000, 2500)] }))
      .toEqual({ costFils: 6000, supplierShareFils: 1000, platformProfitFils: 3000 });
  });

  it('uses the first active offer of an active supplier, like checkout', () => {
    const result = getVariantPricing({ price: 10000, inventorySource: 'SUPPLIER', supplierOffers: [offer(1000, 0, false), offer(2000, 0, true, false), offer(7000)] });
    expect(result.costFils).toBe(7000);
  });

  it('reports a loss without charging a supplier share', () => {
    expect(getVariantPricing({ price: 5000, inventorySource: 'SUPPLIER', supplierOffers: [offer(6000, 5000)] }))
      .toEqual({ costFils: 6000, supplierShareFils: 0, platformProfitFils: -1000 });
  });

  it('leaves cost and profit unknown without a supplier offer', () => {
    const unknown = { costFils: null, supplierShareFils: null, platformProfitFils: null };
    expect(getVariantPricing({ price: 5000, inventorySource: 'INTERNAL', supplierOffers: [offer(1000)] })).toEqual(unknown);
    expect(getVariantPricing({ price: 5000, inventorySource: 'SUPPLIER', supplierOffers: [] })).toEqual(unknown);
  });
});
