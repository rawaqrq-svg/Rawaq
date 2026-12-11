import type { Prisma } from '@prisma/client';

/** The relations `toCardProduct` reads. */
export const productCardInclude = {
  category: { select: { name: true } },
  images: { orderBy: [{ isMain: 'desc' }, { order: 'asc' }] },
  variants: { where: { isActive: true }, orderBy: { price: 'asc' }, include: { shade: { select: { name: true } } } },
} satisfies Prisma.ProductInclude;
