'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import type { CardProduct } from '@/lib/product-card';

interface SuggestedProductsProps {
  products: CardProduct[];
  locale: string;
}

export default function SuggestedProducts({ products, locale }: SuggestedProductsProps) {
  const isAr = locale === 'ar';
  const [mounted, setMounted] = React.useState(false);
  const railRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => setMounted(true), []);
  if (!mounted || !products || products.length === 0) return null;

  const moveRail = (direction: 'next' | 'previous') => {
    railRef.current?.scrollBy({
      left: direction === 'next' ? 280 : -280,
      behavior: 'smooth',
    });
  };

  return (
    <div className="relative">
      <div className="mb-3 flex justify-end gap-2" dir="ltr">
        <button type="button" onClick={() => moveRail('previous')} aria-label={isAr ? 'المنتجات السابقة' : 'Previous products'} className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink shadow-sm transition hover:border-accent hover:bg-linen"><ChevronLeft className="h-4 w-4" /></button>
        <button type="button" onClick={() => moveRail('next')} aria-label={isAr ? 'المنتجات التالية' : 'Next products'} className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink shadow-sm transition hover:border-accent hover:bg-linen"><ChevronRight className="h-4 w-4" /></button>
      </div>
      <div ref={railRef} className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 pt-1 [scrollbar-width:thin] sm:gap-4">
      {products.map((product) => (
        <div key={product.id} className="w-[170px] shrink-0 snap-start sm:w-[210px]">
          <ProductCard product={product} locale={locale} />
        </div>
      ))}
      </div>
    </div>
  );
}
