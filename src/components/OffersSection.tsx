import Link from 'next/link';
import { prisma } from '@/lib/db';
import { ProductCard } from '@/components/ProductCard';
import { toCardProduct } from '@/lib/product-card';
import { productCardInclude } from '@/lib/product-card-query';
import { getBestSellerIds } from '@/lib/sales-rank';

/**
 * OffersSection — القسم 09: العروض والهدايا
 * يعرض عروضاً نشطة فعلية. إذا لا توجد → قسم الهدايا فقط.
 * لا عروض وهمية أبداً.
 */
export async function OffersSection({ locale }: { locale: string }) {
  const isAr = locale === 'ar';

  // 1. العروض النشطة الفعلية (Point 4: compareAt > price والمنتج والمتغير نشط)
  const rawOfferProducts = await prisma.product.findMany({
    where: {
      isVisible: true,
      variants: {
        some: {
          isActive: true,
          compareAt: { not: null },
        },
      },
    },
    take: 8,
    orderBy: { updatedAt: 'desc' },
    include: productCardInclude,
  });

  // تصفية العروض للتأكد من وجود خصم حقيقي (compareAt > price)
  const offerProducts = rawOfferProducts
    .filter((product) => {
      const bestDiscountVariant = product.variants.find(
        (v) => v.compareAt !== null && v.compareAt > v.price
      );
      return Boolean(bestDiscountVariant);
    })
    .slice(0, 4);

  // 2. منتجات الهدايا (tagged as gifts أو من تصنيف الهدايا)
  const giftProducts = await prisma.product.findMany({
    where: {
      isVisible: true,
      OR: [
        { tags: { contains: 'gift', mode: 'insensitive' } },
        { tags: { contains: 'هدية', mode: 'insensitive' } },
        { category: { name: { contains: 'هدايا', mode: 'insensitive' } } },
      ],
    },
    take: 4,
    orderBy: { createdAt: 'desc' },
    include: productCardInclude,
  });

  const hasOffers = offerProducts.length > 0;
  const hasGifts = giftProducts.length > 0;

  if (!hasOffers && !hasGifts) return null;

  const bestSellerIds = await getBestSellerIds();

  return (
    <section
      className="py-16 sm:py-20"
      dir={isAr ? 'rtl' : 'ltr'}
      style={{ background: 'linear-gradient(135deg, #FAF5EC 0%, #EBD3D3 40%, #FAF5EC 100%)' }}
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">

        {/* Offers Block */}
        {hasOffers && (
          <div className="mb-16">
            <div className="mb-10 text-center">
              <span className="rawaq-eyebrow text-brand">{isAr ? 'عروض سارية' : 'ACTIVE OFFERS'}</span>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-ink">
                {isAr ? 'تفاصيل جميلة، بأسعار أجمل' : 'Beautiful details, better prices'}
              </h2>
              <div className="mx-auto mt-4 h-px w-12 bg-blush" />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {offerProducts.map((product) => (
                <ProductCard key={product.id} product={toCardProduct(product, { bestSellerIds })} locale={locale} />
              ))}
            </div>

            <div className="mt-8 text-center">
              <Link href={`/${locale}/offers`} className="btn-rawaq-gold text-sm">
                {isAr ? 'كل العروض' : 'All offers'}
              </Link>
            </div>
          </div>
        )}

        {/* Gifts Block */}
        {hasGifts && (
          <div>
            <div className="mb-10 text-center">
              <span className="rawaq-eyebrow text-brand">{isAr ? 'هدايا مختارة' : 'GIFT IDEAS'}</span>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-ink">
                {isAr ? 'للفرح تفاصيل خاصة' : 'Joy is in the details'}
              </h2>
              <div className="mx-auto mt-4 h-px w-12 bg-blush" />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {giftProducts.map((product) => (
                <ProductCard key={product.id} product={toCardProduct(product, { bestSellerIds })} locale={locale} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
