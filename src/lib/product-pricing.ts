import { calculateSupplierSplit } from './business-finance';

type PricedVariant = {
  price: number;
  inventorySource: string;
  /** Ordered by unitCost then createdAt, the same order checkout uses. */
  supplierOffers: { unitCost: number; supplierProfitShareBps: number; isActive: boolean; supplier: { isActive: boolean } }[];
};

export type VariantPricing = {
  costFils: number | null;
  supplierShareFils: number | null;
  platformProfitFils: number | null;
};

/** Per-unit cost and platform profit, before discounts, matching what checkout would record. */
export function getVariantPricing(variant: PricedVariant): VariantPricing {
  const offer = variant.inventorySource === 'SUPPLIER'
    ? variant.supplierOffers.find((candidate) => candidate.isActive && candidate.supplier.isActive)
    : undefined;
  if (!offer) return { costFils: null, supplierShareFils: null, platformProfitFils: null };

  const split = calculateSupplierSplit(variant.price, offer.unitCost, offer.supplierProfitShareBps);
  return {
    costFils: offer.unitCost,
    supplierShareFils: split.supplierProfitShare,
    platformProfitFils: split.platformProductProfit,
  };
}
