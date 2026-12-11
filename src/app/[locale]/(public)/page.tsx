import Link from 'next/link';
import Image from 'next/image';
import { isRemoteMediaUrl, normalizeMediaUrl } from '@/lib/media';
import { prisma } from '@/lib/db';
import { TatreezDiamond, TatreezBand } from '@/components/RawaqMotifs';
import { BuqjaLogo } from '@/components/BuqjaLogo';
import { CategoryCard } from '@/components/CategoryCard';
import { ProductCard } from '@/components/ProductCard';
import { toCardProduct } from '@/lib/product-card';
import { productCardInclude } from '@/lib/product-card-query';
import { getBestSellerIds } from '@/lib/sales-rank';
import { categoryKind, subtreeIds } from '@/lib/category-cards';
import { getHeroSlides, getHeroCarouselSettings } from '@/actions/homepage-cms';
import { HeroCarousel } from '@/components/HeroCarousel';
import { BestSellersSection } from '@/components/BestSellersSection';
import { OffersSection } from '@/components/OffersSection';
import { InstagramGrid } from '@/components/InstagramGrid';
import type { Metadata } from 'next';

export const revalidate = 3600;
export const metadata: Metadata = {
  title: { absolute: 'بُقجة | كل زينتك بصُرّة وحدة' },
  description: 'بُقجة متجر أونلاين للميكب والعطور ومستلزمات البنت في الأردن. توصيل لكل المحافظات، والدفع عند الاستلام، وكل طلب بيوصلك ملفوف ببقجة.',
};

export default async function StoreFrontPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const isAr = locale !== 'en';

  const [featured, latest, categories, slides, carouselSettings, categoryTree, productCounts, studioProducts] = await Promise.all([
    prisma.product.findMany({
      where: { isVisible: true, isFeatured: true },
      take: 4,
      orderBy: { featuredOrder: 'asc' },
      include: productCardInclude,
    }),
    prisma.product.findMany({
      where: { isVisible: true },
      take: 4,
      orderBy: { createdAt: 'desc' },
      include: productCardInclude,
    }),
    // الأقسام الرئيسية في بُقجة
    prisma.category.findMany({
      where: { isVisible: true, parentId: null },
      take: 6,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    }),
    getHeroSlides(),
    getHeroCarouselSettings(),
    prisma.category.findMany({ where: { isVisible: true }, select: { id: true, parentId: true } }),
    prisma.product.groupBy({ by: ['categoryId'], where: { isVisible: true }, _count: { _all: true } }),
    // Studio shots are the uploads named "…-studio.<ext>"
    prisma.product.findMany({
      where: { isVisible: true, images: { some: { url: { contains: '-studio.' } } } },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      select: {
        categoryId: true,
        images: { where: { url: { contains: '-studio.' } }, orderBy: { order: 'asc' }, take: 1, select: { url: true } },
      },
    }),
  ]);

  const bestSellerIds = await getBestSellerIds();

  const categoryCards = categories.map((cat) => {
    const ids = subtreeIds(cat.id, categoryTree);
    const photo = studioProducts.find((p) => p.categoryId && ids.has(p.categoryId))?.images[0]?.url;
    return {
      id: cat.id,
      name: cat.name,
      kind: categoryKind(cat.slug, cat.name),
      productCount: productCounts.reduce((sum, row) => (row.categoryId && ids.has(row.categoryId) ? sum + row._count._all : sum), 0),
      photoUrl: isRemoteMediaUrl(photo) ? normalizeMediaUrl(photo) : undefined,
    };
  });

  const activeSlides = slides.filter((s) => {
    if (!s.isEnabled) return false;
    const now = new Date();
    if (s.startsAt && new Date(s.startsAt) > now) return false;
    if (s.endsAt && new Date(s.endsAt) < now) return false;
    return true;
  });
  const hasActiveSlides = carouselSettings.enabled && activeSlides.length > 0;

  return (
    <main className="overflow-x-hidden" dir={isAr ? 'rtl' : 'ltr'}>

      {/* ═══════════════════════════════════════════
          03 — HERO BANNER
      ═══════════════════════════════════════════ */}
      <HeroCarousel slides={slides as any} settings={carouselSettings} />

      {/* ═══════════════════════════════════════════
          04 — اكتشفي عالم بُقجة (Categories)
      ═══════════════════════════════════════════ */}
      {categories.length > 0 && (
        <section className="bg-bg py-14 sm:py-20 relative overflow-hidden">
          <TatreezDiamond className="absolute -start-32 top-0 w-96 text-ink opacity-[0.04] pointer-events-none" />
          <div className="mx-auto max-w-7xl px-5 sm:px-8 relative z-10">
            <div className="mb-12 text-center">
              <span className="rawaq-eyebrow">{isAr ? 'اكتشفي تشكيلاتنا' : 'DISCOVER OUR WORLD'}</span>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-ink">
                {isAr ? 'كل زينتك بصُرّة وحدة' : 'All your beauty in one bundle'}
              </h2>
              <p className="mt-3 text-sm text-ink-muted max-w-md mx-auto leading-7">
                {isAr
                  ? 'ميكب وعطور وعناية، كل اللي بتحبيه مجموع بمطرح واحد. نقّي اللي بيشبهك.'
                  : 'From everyday beauty to pieces that carry the spirit of heritage — discover what suits your taste.'}
              </p>
              <TatreezBand color="burgundy" className="mx-auto mt-5 max-w-[192px]" />
            </div>

            <div className="mx-auto grid max-w-5xl grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
              {categoryCards.map(({ id, ...card }) => (
                <CategoryCard key={id} {...card} href={`/${locale}/shop?category=${encodeURIComponent(id)}`} isAr={isAr} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          05 — الأكثر طلباً
      ═══════════════════════════════════════════ */}
      <BestSellersSection locale={locale} />

      {/* ═══════════════════════════════════════════
          06 — مختارات بُقجة (Curated Picks)
      ═══════════════════════════════════════════ */}
      {featured.length > 0 && (
        <ProductSection
          title={isAr ? 'اختيارات بُقجة' : 'Buqja picks'}
          eyebrow={isAr ? 'نقّيناها إلك' : 'BUQJA PICKS'}
          description={isAr
            ? 'نقّيناها بذوق بنت البلد، عشان تلاقي اللي بيناسبك بسرعة.'
            : 'Picked with care to suit your everyday.'}
          products={featured}
          bestSellerIds={bestSellerIds}
          locale={locale}
          bg="bg-blush/30"
        />
      )}

      {/* ═══════════════════════════════════════════
          07 — من تراثنا إلى جمالكِ (Heritage)
      ═══════════════════════════════════════════ */}
      <section className="bg-brand py-16 sm:py-24 relative overflow-hidden" dir={isAr ? 'rtl' : 'ltr'}>
        <TatreezDiamond className="absolute -end-16 -bottom-16 w-80 text-white opacity-[0.07] pointer-events-none" />
        <TatreezDiamond className="absolute -start-16 top-0 w-64 text-white opacity-[0.05] pointer-events-none rotate-180" />

        <div className="mx-auto max-w-7xl px-5 sm:px-8 relative z-10">
          <div className="grid md:grid-cols-[1fr_auto] gap-10 items-center">
            {/* Text */}
            <div className="max-w-xl">
              <span className="rawaq-eyebrow text-linen">{isAr ? 'من إيد الأم' : 'OUR HERITAGE'}</span>
              <h2 className="mt-5 text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-[1.3]">
                {isAr ? 'كل زينتك' : 'All your beauty'}
                <br />
                <span className="text-linen">{isAr ? 'بصُرّة وحدة' : 'in one bundle'}</span>
              </h2>
              <p className="mt-6 text-base sm:text-lg leading-8 text-white/70 max-w-lg">
                {isAr
                  ? 'زمان كانت الأم تجمع جهاز بنتها ببقجة مطرزة بإيدها. إحنا رجّعنا الفكرة، وكل طلبية بتوصلك ملفوفة كأنها هدية من الأهل.'
                  : 'Mothers used to gather a bride\'s treasures in a hand-embroidered bundle. Every Buqja order arrives wrapped like a gift from home.'}
              </p>
              {/* Tatreez divider */}
              <TatreezBand color="saffron" className="my-7 max-w-[200px]" />
              <Link href={`/${locale}/about`} className="btn-rawaq-ghost btn-rawaq-ghost--on-dark text-sm">
                {isAr ? 'تعرّفي على قصتنا' : 'Discover our story'}
              </Link>
            </div>

            {/* Logo visual */}
            <div className="flex items-center justify-center md:justify-end">
              <div className="relative flex items-center justify-center w-48 h-48 sm:w-56 sm:h-56 rounded-full bg-white/5 border border-white/10">
                <div className="absolute inset-3 rounded-full bg-white/5 border border-white/10" />
                <BuqjaLogo variant="onBrand" layout="stacked" size="lg" showLatin className="relative" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          08 — وصل حديثاً (New Arrivals)
      ═══════════════════════════════════════════ */}
      {latest.length > 0 && (
        <ProductSection
          title={isAr ? 'وصل جديد' : 'Just arrived'}
          eyebrow={isAr ? 'جديد بُقجة' : 'NEW AT BUQJA'}
          products={latest}
          bestSellerIds={bestSellerIds}
          locale={locale}
          bg="bg-bg"
        />
      )}

      {/* ═══════════════════════════════════════════
          09 — العروض والهدايا
      ═══════════════════════════════════════════ */}
      <OffersSection locale={locale} />

      {/* ═══════════════════════════════════════════
          10 — لماذا بُقجة؟ (Why Buqja)
      ═══════════════════════════════════════════ */}
      <section className="bg-white py-14 sm:py-20 relative" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-12 text-center">
            <span className="rawaq-eyebrow">{isAr ? 'ليش بُقجة؟' : 'WHY BUQJA'}</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-ink">
              {isAr ? 'دلال من أول الطلب لآخره' : 'Service, trust & care'}
            </h2>
            <div className="mx-auto mt-4 h-px w-12 bg-accent" />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {(isAr ? [
              { icon: '✦', title: 'توصيل لكل الأردن', text: 'من عمّان للعقبة، طلبيتك بتوصلك لباب البيت.' },
              { icon: '◇', title: 'الدفع عند الاستلام', text: 'ما بتدفعي إشي إلا لما تمسكي طلبيتك بإيدك.' },
              { icon: '❋', title: 'منتجات أصلية', text: 'بنختارها وحدة وحدة، وأسعارنا واضحة.' },
              { icon: '◉', title: 'كل طلب ملفوف ببقجة', text: 'بيوصلك مرتب ومدلّل، كأنه هدية من الأهل.' },
            ] : [
              { icon: '✦', title: 'Delivery across Jordan', text: 'From Amman to Aqaba, right to your door.' },
              { icon: '◇', title: 'Cash on delivery', text: 'Pay only when your order is in your hands.' },
              { icon: '❋', title: 'Authentic products', text: 'Chosen one by one, with clear prices.' },
              { icon: '◉', title: 'Wrapped in a bundle', text: 'Every order arrives wrapped like a gift from home.' },
            ]).map(({ icon, title, text }) => (
              <article
                key={title}
                className="group flex flex-col items-start gap-4 rounded-2xl border border-line bg-white p-6 sm:p-7 hover:border-accent/40 hover:shadow-md transition-all duration-300"
              >
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-linen text-ink text-lg font-bold group-hover:bg-brand group-hover:text-white transition-colors duration-300"
                >
                  {icon}
                </span>
                <div>
                  <h3 className="text-base font-bold text-ink mb-1">{title}</h3>
                  <p className="text-sm leading-7 text-ink-muted">{text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          11 — مجتمع بُقجة (Instagram)
      ═══════════════════════════════════════════ */}
      <InstagramGrid locale={locale} />

    </main>
  );
}

/* ══════════════════════════════════════════════════════
   SHARED — Product Section Helper
   ══════════════════════════════════════════════════════ */
function ProductSection({
  title,
  eyebrow,
  description,
  products,
  locale,
  bg = 'bg-white',
  bestSellerIds,
}: {
  title: string;
  eyebrow: string;
  description?: string;
  products: Parameters<typeof toCardProduct>[0][];
  bestSellerIds: string[];
  locale: string;
  bg?: string;
}) {
  const isAr = locale === 'ar';
  return (
    <section className={`${bg} py-16 sm:py-20`} dir={isAr ? 'rtl' : 'ltr'}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Heading */}
        <div className="mb-10 text-center">
          <span className="rawaq-eyebrow">{eyebrow}</span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-ink">{title}</h2>
          {description && <p className="mt-3 text-sm text-ink-muted max-w-sm mx-auto leading-7">{description}</p>}
          <div className="mx-auto mt-4 h-px w-10 bg-brand" />
        </div>

        {products.length ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={toCardProduct(product, { bestSellerIds })} locale={locale} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-line bg-bg px-6 py-16 text-center">
            <span aria-hidden="true" className="block text-4xl text-brand/40 mb-4">✦</span>
            <p className="text-ink-muted">{isAr ? 'تُجهّز بُقجة مختاراتها الجديدة قريباً.' : 'New selections coming soon.'}</p>
          </div>
        )}

        <div className="mt-10 text-center">
          <Link href={`/${locale}/shop`} className="btn-rawaq-gold text-sm">
            {isAr ? 'عرض جميع المنتجات' : 'View all products'}
          </Link>
        </div>
      </div>
    </section>
  );
}
