import Link from 'next/link';
import { prisma } from '@/lib/db';
import { ProductCard } from '@/components/ProductCard';
import { toCardProduct } from '@/lib/product-card';
import { productCardInclude } from '@/lib/product-card-query';
import { getSalesQuantities, getBestSellerIds, rankProductIds } from '@/lib/sales-rank';

/**
 * BestSellersSection — القسم 05: الأكثر طلباً
 * يعتمد مبيعات حقيقية. إذا لا توجد بيانات كافية → fallback.
 */
export async function BestSellersSection({ locale }: { locale: string }) {
  const isAr = locale === 'ar';

  // مبيعات حقيقية (طلبات إلكترونية + نقطة البيع)
  const productQuantityMap = await getSalesQuantities();
  const sortedProductIds = rankProductIds(productQuantityMap);
  const bestSellerIds = await getBestSellerIds();

  let products: any[] = [];
  let isFallback = false;

  if (sortedProductIds.length >= 3) {
    const rawProducts = await prisma.product.findMany({
      where: {
        id: { in: sortedProductIds.slice(0, 10) },
        isVisible: true,
      },
      include: productCardInclude,
    });

    // ترتيب حسب إجمالي المبيعات
    products = rawProducts
      .sort((a, b) => (productQuantityMap[b.id] || 0) - (productQuantityMap[a.id] || 0))
      .slice(0, 4);
  }

  // Fallback ذكي وأنيق إذا كانت المبيعات في البداية
  if (products.length < 4) {
    isFallback = true;
    products = await prisma.product.findMany({
      where: { isVisible: true, isFeatured: true },
      take: 4,
      orderBy: { featuredOrder: 'asc' },
      include: productCardInclude,
    });
    if (products.length < 4) {
      products = await prisma.product.findMany({
        where: { isVisible: true },
        take: 4,
        orderBy: { createdAt: 'desc' },
        include: productCardInclude,
      });
    }
  }

  if (products.length === 0) return null;

  const title = isFallback
    ? (isAr ? 'منتجات تستحق الاكتشاف' : 'Products Worth Discovering')
    : (isAr ? 'الأكثر طلباً' : 'Most Popular');

  const eyebrow = isFallback
    ? (isAr ? 'اختيارات بُقجة' : 'BUQJA PICKS')
    : (isAr ? 'يحبها عملاؤنا' : 'LOVED BY CUSTOMERS');

  return (
    <section className="bg-linen py-16 sm:py-20" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Heading */}
        <div className="mb-10 text-center">
          <span className="rawaq-eyebrow">{eyebrow}</span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-ink">{title}</h2>
          <div className="mx-auto mt-4 h-px w-12 bg-accent" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={toCardProduct(product, { bestSellerIds })} locale={locale} />
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link href={`/${locale}/shop`} className="btn-rawaq-gold text-sm">
            {isAr ? 'عرض جميع المنتجات' : 'View all products'}
          </Link>
        </div>
      </div>
    </section>
  );
}
