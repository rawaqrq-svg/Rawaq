'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ProductCard } from '@/components/ProductCard';
import { toCardProduct } from '@/lib/product-card';
import type { CardSource } from '@/lib/product-card';

interface Category {
  id: string;
  name: string;
  slug: string;
  products: CardSource[];
}

export function MobileCategoriesFeed({ categories, locale, isAr }: { categories: Category[], locale: string, isAr: boolean }) {
  // Track which categories are expanded into a grid
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});

  const toggleExpand = (catId: string) => {
    setExpandedCats(prev => ({ ...prev, [catId]: !prev[catId] }));
  };

  return (
    <div className="md:hidden space-y-16">
      {categories.map(category => {
        if (!category.products || category.products.length === 0) return null;
        const isExpanded = !!expandedCats[category.id];

        return (
          <div key={category.id} className="space-y-5">
            <div className="flex items-end justify-between px-2">
              <div>
                <p className="rawaq-eyebrow text-brand mb-1">{isAr ? 'تشكيلة' : 'EDIT'}</p>
                <h3 className="text-2xl font-bold font-heading text-ink">
                  {category.name}
                </h3>
              </div>
              <Link href={`/${locale}/shop?category=${category.id}`} className="text-xs font-bold text-ink pb-1 flex items-center gap-1 group">
                {isAr ? 'عرض الكل' : 'View all'}
                <span className="transition-transform group-hover:-translate-x-1" aria-hidden="true">{isAr ? '←' : '→'}</span>
              </Link>
            </div>
            
            <div 
              className={`pb-4 ${isExpanded ? 'grid grid-cols-2 gap-3 px-2' : 'flex overflow-x-auto snap-x snap-mandatory gap-4 px-2'}`}
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {category.products.map(product => (
                <div key={product.id} className={`snap-start shrink-0 ${isExpanded ? 'w-full' : 'w-[200px]'}`}>
                  <ProductCard product={toCardProduct(product)} locale={locale} />
                </div>
              ))}
            </div>

            {category.products.length > 2 && (
              <div className="px-2">
                <button 
                  onClick={() => toggleExpand(category.id)}
                  className="w-full py-3.5 bg-transparent border border-accent text-ink text-sm font-bold rounded-full transition-colors active:bg-accent active:text-ink"
                >
                  {isExpanded ? (isAr ? 'عرض أقل' : 'Show less') : (isAr ? 'عرض المزيد من ' + category.name : 'Show more from ' + category.name)}
                </button>
              </div>
            )}
          </div>
        );
      })}
      
      <style dangerouslySetInnerHTML={{__html: `
        .snap-x::-webkit-scrollbar { display: none; }
      `}} />
    </div>
  );
}
