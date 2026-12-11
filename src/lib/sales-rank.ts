import { cache } from 'react';
import { prisma } from '@/lib/db';

const BEST_SELLER_COUNT = 8;

/** Units sold per product: online orders (not cancelled, refunded or draft) plus completed POS sales. */
export const getSalesQuantities = cache(async (): Promise<Record<string, number>> => {
  const [orderSales, posSales] = await Promise.all([
    prisma.orderItem.groupBy({
      by: ['productId'],
      where: { order: { status: { notIn: ['CANCELLED', 'REFUNDED', 'DRAFT'] } } },
      _sum: { quantity: true },
    }),
    prisma.saleItem.findMany({
      where: { sale: { status: 'COMPLETED' } },
      select: { quantity: true, variant: { select: { productId: true } } },
    }),
  ]);

  const quantities: Record<string, number> = {};
  const add = (id: string | null | undefined, quantity: number) => {
    if (id && quantity > 0) quantities[id] = (quantities[id] || 0) + quantity;
  };
  for (const item of orderSales) add(item.productId, item._sum.quantity ?? 0);
  for (const item of posSales) add(item.variant?.productId, item.quantity);
  return quantities;
});

export function rankProductIds(quantities: Record<string, number>): string[] {
  return Object.entries(quantities).sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

export async function getBestSellerIds(): Promise<string[]> {
  return rankProductIds(await getSalesQuantities()).slice(0, BEST_SELLER_COUNT);
}
