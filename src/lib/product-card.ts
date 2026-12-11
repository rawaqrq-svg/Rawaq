import { normalizeMediaUrl } from '@/lib/media';

const NEW_FOR_DAYS = 30;

type SourceVariant = {
  id: string;
  sku: string;
  size: string;
  name?: string | null;
  colorName?: string | null;
  colorHex?: string | null;
  mainImage?: string | null;
  shade?: { name: string } | null;
  price: number;
  compareAt?: number | null;
  isActive?: boolean;
};

export type CardSource = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  createdAt: Date | string;
  category?: { name: string } | null;
  images?: { url: string; isMain?: boolean }[];
  variants?: SourceVariant[];
};

export type CardProduct = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  categoryName: string | null;
  imageUrl: string;
  /** Lowest active price in fils; 0 when nothing is on sale. */
  price: number;
  hasPriceRange: boolean;
  compareAt: number | null;
  discountPct: number;
  isNew: boolean;
  isBestSeller: boolean;
  /** Set when there is exactly one variant, so the card can add it directly. */
  cartItem: {
    variantId: string;
    sku: string;
    size: string;
    variantName: string;
    colorHex: string | null;
    price: number;
    image: string | null;
  } | null;
  /** Set when the shopper has to pick on the product page. */
  choose: 'shade' | 'size' | null;
};

export function formatCardPrice(fils: number, isAr: boolean): string {
  const amount = fils % 1000 === 0 ? String(fils / 1000) : (fils / 1000).toFixed(3);
  return `${amount} ${isAr ? 'د.أ' : 'JOD'}`;
}

export function toCardProduct(
  product: CardSource,
  { bestSellerIds = [], now = new Date() }: { bestSellerIds?: string[]; now?: Date } = {},
): CardProduct {
  const variants = (product.variants ?? []).filter((v) => v.isActive !== false).sort((a, b) => a.price - b.price);
  const cheapest = variants[0];
  const mainImage = product.images?.find((img) => img.isMain) ?? product.images?.[0];
  const imageUrl = normalizeMediaUrl(mainImage?.url).replace('local://', '/');
  const compareAt = cheapest?.compareAt && cheapest.compareAt > cheapest.price ? cheapest.compareAt : null;
  const single = variants.length === 1 ? cheapest : null;
  const shade = single?.shade?.name || single?.colorName;

  return {
    id: product.id,
    slug: product.slug,
    nameAr: product.nameAr,
    nameEn: product.nameEn,
    categoryName: product.category?.name ?? null,
    imageUrl,
    price: cheapest?.price ?? 0,
    hasPriceRange: variants.some((v) => v.price !== cheapest.price),
    compareAt,
    discountPct: compareAt ? Math.round(((compareAt - cheapest.price) / compareAt) * 100) : 0,
    isNew: now.getTime() - new Date(product.createdAt).getTime() <= NEW_FOR_DAYS * 86_400_000,
    isBestSeller: bestSellerIds.includes(product.id),
    cartItem: single
      ? {
          variantId: single.id,
          sku: single.sku,
          size: single.size || single.name || '',
          variantName: shade ? `${single.size} - ${shade}` : single.name || single.size,
          colorHex: single.colorHex ?? null,
          price: single.price,
          image: normalizeMediaUrl(single.mainImage) || imageUrl || null,
        }
      : null,
    choose:
      variants.length > 1
        ? variants.some((v) => v.shade?.name || v.colorName || v.colorHex) ? 'shade' : 'size'
        : null,
  };
}
