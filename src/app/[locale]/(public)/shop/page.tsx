import { prisma } from '@/lib/db';
import { PaginatedProductGrid } from '@/components/PaginatedProductGrid';
import { TatreezDiamond } from '@/components/RawaqMotifs';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import type { Prisma } from '@prisma/client';
import { isRemoteMediaUrl, normalizeMediaUrl } from '@/lib/media';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale !== 'en';
  return {
    title: { absolute: isAr ? 'المتجر | بُقجة' : 'Shop | Buqja' },
    description: isAr
      ? 'تصفحي تشكيلات بُقجة في الجمال والأزياء والعطور، واكتشفي المنتجات المتاحة.'
      : 'Browse Buqja beauty, fashion, and perfumes, and discover the available collection.',
    openGraph: {
      title: isAr ? 'متجر بُقجة' : 'Buqja Shop',
      images: ['/opengraph-image.png'],
      description: isAr ? 'تصفحي تشكيلات بُقجة' : 'Explore the Buqja collection',
      locale: isAr ? 'ar_JO' : 'en_US',
    },
  };
}

export default async function ShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const isAr = locale !== 'en';

  const q = typeof sp.q === 'string' ? sp.q.trim() : '';
  const categoryStr = typeof sp.category === 'string' ? sp.category : '';


  // 1. جلب كافة الأقسام المفعلة وشجرتها الهرمية الكاملة
  const allCategories = await prisma.category.findMany({
    where: { isVisible: true },
    select: {
      id: true,
      name: true,
      slug: true,
      parentId: true,
      sortOrder: true,
      imagePath: true,
      defaultTemplateId: true,
      children: {
        where: { isVisible: true },
        select: {
          id: true,
          name: true,
          slug: true,
          parentId: true,
          imagePath: true,
          defaultTemplateId: true,
          children: {
            where: { isVisible: true },
            select: {
              id: true,
              name: true,
              slug: true,
              parentId: true,
              imagePath: true,
              defaultTemplateId: true,
            },
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          },
        },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      },
    },
    orderBy: [
      { sortOrder: 'asc' },
      { name: 'asc' },
    ],
  });

  const rootCategories = allCategories.filter(c => !c.parentId);
  const rootCategoryById = new Map<string, string>();
  for (const root of rootCategories) {
    rootCategoryById.set(root.id, root.id);
    for (const child of root.children) {
      rootCategoryById.set(child.id, root.id);
      for (const leaf of child.children) rootCategoryById.set(leaf.id, root.id);
    }
  }

  // 2. كشف مسار القسم المختار لتطبيق التجميع التراكمي (Rollup)
  let targetCategoryIds: string[] = [];
  let activeRootId: string | null = null;
  let activeSubId: string | null = null;
  let activeLeafId: string | null = null;
  let activeCatName: string | null = null;

  if (categoryStr) {
    for (const root of rootCategories) {
      if (root.id === categoryStr) {
        activeRootId = root.id;
        activeCatName = root.name;
        targetCategoryIds = [
          root.id,
          ...root.children.map(c => c.id),
          ...root.children.flatMap(c => c.children.map(gc => gc.id)),
        ];
        break;
      }
      for (const sub of root.children) {
        if (sub.id === categoryStr) {
          activeRootId = root.id;
          activeSubId = sub.id;
          activeCatName = sub.name;
          targetCategoryIds = [
            sub.id,
            ...sub.children.map(c => c.id),
          ];
          break;
        }
        for (const leaf of sub.children) {
          if (leaf.id === categoryStr) {
            activeRootId = root.id;
            activeSubId = sub.id;
            activeLeafId = leaf.id;
            activeCatName = leaf.name;
            targetCategoryIds = [leaf.id];
            break;
          }
        }
      }
    }

    if (targetCategoryIds.length === 0) {
      targetCategoryIds = [categoryStr];
    }
  }

  const activeRoot = activeRootId ? rootCategories.find(c => c.id === activeRootId) : null;
  const activeSubList = activeRoot?.children || [];
  const activeSub = activeSubId ? activeSubList.find(c => c.id === activeSubId) : null;
  const activeLeafList = activeSub?.children || [];

  // 3. بناء شرط البحث الشامل Prisma Where
  const where: Prisma.ProductWhereInput = { isVisible: true };

  if (targetCategoryIds.length > 0) {
    where.categoryId = { in: targetCategoryIds };
  }

  if (q) {
    where.OR = [
      { nameAr: { contains: q, mode: 'insensitive' } },
      { nameEn: { contains: q, mode: 'insensitive' } },
      { shortDescription: { contains: q, mode: 'insensitive' } },
      { tags: { contains: q, mode: 'insensitive' } },
    ];
  }

  // 4. المنتجات والعدد الإجمالي
  const [products, totalCount, categoryImageProducts] = await Promise.all([
    prisma.product.findMany({
      where,
      take: 40,
      skip: 0,
      include: {
        variants: {
          where: { isActive: true },
          orderBy: { price: 'asc' },
          include: {
            supplierOffers: {
              where: { isActive: true, supplier: { isActive: true } },
              select: { stock: true },
            },
          },
        },
        images: { orderBy: { order: 'asc' } },
        category: true,
        brand: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.count({ where }),
    prisma.product.findMany({
      where: {
        isVisible: true,
        categoryId: { in: Array.from(rootCategoryById.keys()) },
        images: { some: {} },
      },
      select: {
        categoryId: true,
        images: {
          select: { url: true },
          orderBy: [{ isMain: 'desc' }, { order: 'asc' }],
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const categoryImagesByRoot = new Map<string, string>();
  for (const product of categoryImageProducts) {
    const rootId = rootCategoryById.get(product.categoryId);
    const imageUrl = normalizeMediaUrl(product.images[0]?.url);
    if (rootId && imageUrl && isRemoteMediaUrl(imageUrl) && !categoryImagesByRoot.has(rootId)) {
      categoryImagesByRoot.set(rootId, imageUrl);
    }
  }

  // أيقونات تمييز الأقسام الرئيسية في بُقجة
  const categoryIcons: Record<string, string> = {
    'makeup': '💄',
    'fashion-abayas': '👗',
    'perfumes-fragrances': '🌸',
    'skincare': '✨',
    'gifts-sets': '🎁',
    'accessories': '💍',
  };

  return (
    <div className="min-h-screen bg-white pb-16 sm:pb-24">
      {/* ── Header Banner ── */}
      <div className="relative overflow-hidden border-b border-accent/60 bg-brand py-14 text-center text-white sm:py-20">
        <TatreezDiamond className="absolute -start-20 -bottom-20 w-80 text-white opacity-10 pointer-events-none scale-x-[-1]" />
        <p className="relative z-10 rawaq-eyebrow text-linen">BUQJA</p>
        <h1 className="relative z-10 mt-3 text-4xl !text-white font-heading md:text-5xl">
          {activeCatName ? activeCatName : (isAr ? 'تسوّقي بُقجة' : 'Shop Buqja')}
        </h1>
        <p className="relative mx-auto mt-3 max-w-xl px-5 text-sm leading-7 text-white/80">
          {isAr ? 'عالم من الجمال والأزياء والعطور، مختار بعناية ليلائم ذوقكِ الراقي.' : 'Beauty, fashion, and perfumes, carefully curated for your refined taste.'}
        </p>
      </div>

      <div className="mx-auto mt-6 sm:mt-8 max-w-7xl px-4 sm:px-8">

        {/* ── Level 1: الأقسام الرئيسية (Circular Visual Navigation With Images) ── */}
        <div className="mb-4 w-full overflow-x-auto pb-2 hide-scrollbar">
          <div className="flex gap-4 sm:gap-6 min-w-max">
            <Link
              href={`/${locale}/shop`}
              className={`group flex flex-col items-center gap-2 sm:gap-3 w-[74px] sm:w-24 ${!categoryStr ? 'opacity-100' : 'opacity-65 hover:opacity-100 transition-opacity'}`}
            >
              <div className={`w-16 h-16 sm:w-[84px] sm:h-[84px] rounded-full border-2 p-1 transition-all duration-300 ${!categoryStr ? 'border-accent shadow-md scale-105' : 'border-line group-hover:border-line'}`}>
                <div className="w-full h-full rounded-full bg-line flex items-center justify-center text-ink overflow-hidden shadow-inner">
                   <span aria-hidden="true" className="text-xl">✦</span>
                </div>
              </div>
              <span className={`text-[11px] sm:text-[13px] text-center leading-tight ${!categoryStr ? 'text-ink font-bold' : 'text-ink-muted font-medium'}`}>
                {isAr ? 'الكل' : 'All'}
              </span>
            </Link>

            {rootCategories.map((cat) => {
              const isRootActive = activeRootId === cat.id;
              const icon = categoryIcons[cat.slug] || '✦';
              const storedCategoryImageUrl = normalizeMediaUrl(cat.imagePath);
              const categoryImageUrl = isRemoteMediaUrl(storedCategoryImageUrl)
                ? storedCategoryImageUrl
                : categoryImagesByRoot.get(cat.id);
              return (
                <Link
                  key={cat.id}
                  href={`/${locale}/shop?category=${encodeURIComponent(cat.id)}`}
                  className={`group flex flex-col items-center gap-2 sm:gap-3 w-[74px] sm:w-24 ${isRootActive ? 'opacity-100' : 'opacity-70 hover:opacity-100 transition-opacity'}`}
                >
                  <div className={`w-16 h-16 sm:w-[84px] sm:h-[84px] rounded-full border-2 p-0.5 transition-all duration-300 ${isRootActive ? 'border-accent shadow-lg scale-105 ring-2 ring-accent/30' : 'border-line group-hover:border-accent'}`}>
                    <div className={`w-full h-full rounded-full flex items-center justify-center overflow-hidden relative shadow-inner bg-line`}>
                      {categoryImageUrl ? (
                        <Image
                          src={categoryImageUrl}
                          alt={cat.name}
                          fill
                          unoptimized
                          sizes="84px"
                          className="object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      ) : (
                        <span aria-hidden="true" className="text-2xl">{icon}</span>
                      )}
                    </div>
                  </div>
                  <span className={`text-[11px] sm:text-[13px] text-center leading-tight ${isRootActive ? 'text-ink font-bold' : 'text-ink-muted font-medium'}`}>
                    {cat.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* ── Level 2: الأقسام الفرعية التفاعلية ── */}
        {activeRoot && activeSubList.length > 0 && (
          <div className="mb-3 w-full overflow-x-auto pb-2 hide-scrollbar">
            <div className="flex items-center gap-2 min-w-max p-1 bg-white/80 backdrop-blur-sm rounded-2xl border border-line px-3 shadow-xs">
              <span className="text-xs font-bold text-brand pe-2 border-e border-line">
                {activeRoot.name}:
              </span>
              <Link
                href={`/${locale}/shop?category=${encodeURIComponent(activeRoot.id)}`}
                className={`text-xs px-3 py-1.5 rounded-xl font-semibold transition-all ${
                  categoryStr === activeRoot.id
                    ? 'bg-brand text-white shadow-sm'
                    : 'text-ink-muted hover:bg-line hover:text-ink'
                }`}
              >
                {isAr ? `كل ${activeRoot.name}` : `All ${activeRoot.name}`}
              </Link>
              {activeSubList.map((sub) => {
                const isSubActive = activeSubId === sub.id;
                return (
                  <Link
                    key={sub.id}
                    href={`/${locale}/shop?category=${encodeURIComponent(sub.id)}`}
                    className={`text-xs px-3 py-1.5 rounded-xl font-semibold transition-all ${
                      isSubActive
                        ? 'bg-brand text-white shadow-sm'
                        : 'text-ink-muted hover:bg-line hover:text-ink'
                    }`}
                  >
                    {sub.name}
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Level 3: الأصناف التخصصية ── */}
        {activeSub && activeLeafList.length > 0 && (
          <div className="mb-5 w-full overflow-x-auto pb-2 hide-scrollbar">
            <div className="flex items-center gap-2 min-w-max p-1 bg-bg rounded-2xl border border-line/70 px-3">
              <span className="text-[11px] font-bold text-ink-muted pe-2 border-e border-line">
                {activeSub.name}:
              </span>
              <Link
                href={`/${locale}/shop?category=${encodeURIComponent(activeSub.id)}`}
                className={`text-[11px] px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  categoryStr === activeSub.id
                    ? 'bg-accent text-ink shadow-sm'
                    : 'text-ink-muted hover:bg-line hover:text-ink'
                }`}
              >
                {isAr ? `كل ${activeSub.name}` : `All ${activeSub.name}`}
              </Link>
              {activeLeafList.map((leaf) => {
                const isLeafActive = categoryStr === leaf.id;
                return (
                  <Link
                    key={leaf.id}
                    href={`/${locale}/shop?category=${encodeURIComponent(leaf.id)}`}
                    className={`text-[11px] px-2.5 py-1 rounded-lg font-semibold transition-all ${
                      isLeafActive
                        ? 'bg-accent text-ink shadow-sm'
                        : 'text-ink-muted hover:bg-white hover:text-ink'
                    }`}
                  >
                    {leaf.name}
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* ── مسار التصفح الحي (Breadcrumbs Trail) ── */}
        <div className="mb-6 flex items-center gap-2 text-xs text-ink-muted">
          <Link href={`/${locale}`} className="hover:text-brand transition-colors">{isAr ? 'الرئيسية' : 'Home'}</Link>
          <span>/</span>
          <Link href={`/${locale}/shop`} className="hover:text-brand transition-colors">{isAr ? 'المتجر' : 'Shop'}</Link>
          {activeRoot && (
            <>
              <span>/</span>
              <Link href={`/${locale}/shop?category=${activeRoot.id}`} className="hover:text-brand transition-colors">{activeRoot.name}</Link>
            </>
          )}
          {activeSub && (
            <>
              <span>/</span>
              <Link href={`/${locale}/shop?category=${activeSub.id}`} className="hover:text-brand transition-colors">{activeSub.name}</Link>
            </>
          )}
          {activeLeafId && activeCatName && (
            <>
              <span>/</span>
              <span className="font-bold text-ink">{activeCatName}</span>
            </>
          )}
        </div>

        {/* ── Main Catalog Grid ── */}
        <div className="w-full">
          {/* Products Grid Area */}
          <main className="flex-1 w-full min-w-0">
            <PaginatedProductGrid
              initialProducts={products}
              totalCount={totalCount}
              locale={locale}
              filters={{ categoryId: categoryStr, q }}
            />

            {products.length === 0 && (
              <div className="text-center py-28 rounded-3xl border border-dashed border-line bg-white p-8 shadow-xs">
                <span aria-hidden="true" className="block text-5xl text-brand/40 mb-4">✦</span>
                <h3 className="text-lg font-bold text-ink mb-2">
                  {isAr ? 'لم نعثر على منتجات مطابقة' : 'No matching products found'}
                </h3>
                <p className="text-sm text-ink-muted max-w-sm mx-auto mb-6">
                  {isAr ? 'جربي قسماً آخر أو ابحثي عن منتج مختلف.' : 'Try another category or search for a different product.'}
                </p>
                <Link
                  href={`/${locale}/shop`}
                  className="inline-flex items-center gap-2 bg-brand text-white px-5 py-2.5 rounded-full text-xs font-bold shadow-sm hover:bg-brand-hover transition-colors"
                >
                  {isAr ? 'عرض كل المنتجات' : 'View all products'}
                </Link>
              </div>
            )}
          </main>
        </div>

      </div>
    </div>
  );
}
