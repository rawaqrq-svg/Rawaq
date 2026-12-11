'use server';

import { prisma } from '@/lib/db';
import { subtreeIds } from '@/lib/category-cards';
import { toCardProduct } from '@/lib/product-card';
import { productCardInclude } from '@/lib/product-card-query';
import { getBestSellerIds } from '@/lib/sales-rank';
import type { Prisma } from '@prisma/client';

export async function getPaginatedProducts({
  skip = 0,
  take = 40,
  categoryId = '',
  q = '',
}: {
  skip?: number;
  take?: number;
  categoryId?: string;
  q?: string;
}) {
  const where: Prisma.ProductWhereInput = { isVisible: true };
  
  // Same scope as the shop page: a category includes all of its subcategories.
  if (categoryId) {
    const categories = await prisma.category.findMany({
      where: { isVisible: true },
      select: { id: true, parentId: true },
    });
    where.categoryId = { in: [...subtreeIds(categoryId, categories)] };
  }
  
  if (q) {
    where.OR = [
      { nameAr: { contains: q, mode: 'insensitive' } },
      { nameEn: { contains: q, mode: 'insensitive' } },
      { shortDescription: { contains: q, mode: 'insensitive' } },
      { tags: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take,
      include: {
        variants: { orderBy: { price: 'asc' }, include: { shade: { select: { name: true } } } },
        images: { orderBy: { order: 'asc' } },
        category: true,
      },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.product.count({ where })
  ]);

  for (const product of products) for (const variant of product.variants) {
    variant.stock = variant.isActive ? 1 : 0;
  }
  return { success: true, products, total };
}

export async function getWishlistCards(ids: string[]) {
  const wanted = ids.filter((id) => typeof id === 'string').slice(0, 100);
  if (!wanted.length) return [];
  const [products, bestSellerIds] = await Promise.all([
    prisma.product.findMany({ where: { id: { in: wanted }, isVisible: true }, include: productCardInclude }),
    getBestSellerIds(),
  ]);
  return products.map((product) => toCardProduct(product, { bestSellerIds }));
}
