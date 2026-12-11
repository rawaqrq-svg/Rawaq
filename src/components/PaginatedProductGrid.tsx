'use client';

import React, { useState } from 'react';
import { getPaginatedProducts } from '@/actions/shop';
import { ProductCard } from '@/components/ProductCard';
import { toCardProduct } from '@/lib/product-card';

export function PaginatedProductGrid({
  initialProducts,
  totalCount,
  locale,
  filters,
  bestSellerIds = [],
}: {
  initialProducts: any[];
  totalCount: number;
  locale: string;
  filters: { categoryId: string, q: string };
  bestSellerIds?: string[];
}) {
  const [products, setProducts] = useState(initialProducts);
  const [loading, setLoading] = useState(false);
  const [skip, setSkip] = useState(initialProducts.length);
  const isAr = locale === 'ar';

  React.useEffect(() => {
    setProducts(initialProducts);
    setSkip(initialProducts.length);
  }, [initialProducts]);

  const hasMore = skip < totalCount;

  const handleLoadMore = async () => {
    if (loading || !hasMore) return;
    setLoading(true);

    const res = await getPaginatedProducts({
      skip,
      take: 40,
      ...filters
    });

    if (res.success && res.products) {
      setProducts(prev => [...prev, ...res.products]);
      setSkip(prev => prev + res.products.length);
    }

    setLoading(false);
  };

  return (
    <div className="w-full">
      <div className="mb-8 flex items-center justify-between border-b border-line pb-4">
        <span className="text-sm font-bold tracking-wider text-ink-muted uppercase">
          {isAr ? `عرض ${products.length} من ${totalCount}` : `Showing ${products.length} of ${totalCount}`}
        </span>
        <select className="appearance-none bg-transparent text-sm font-bold text-ink focus:outline-none cursor-pointer pe-4 relative">
          <option>{isAr ? 'ترتيب حسب: الأحدث' : 'Sort by: Latest'}</option>
        </select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
        {products.map((product) => (
          <ProductCard key={product.id} product={toCardProduct(product, { bestSellerIds })} locale={locale} />
        ))}
      </div>

      {hasMore && (
        <div className="mt-16 flex justify-center">
          <button
            onClick={handleLoadMore}
            disabled={loading}
            className="btn-rawaq-gold"
          >
            {loading && (
              <svg className="animate-spin -ms-1 me-2 h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            )}
            {isAr ? 'عرض المزيد' : 'Load more'}
          </button>
        </div>
      )}
    </div>
  );
}
