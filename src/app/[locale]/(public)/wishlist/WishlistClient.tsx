'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getWishlistCards } from '@/actions/shop';
import { ProductCard } from '@/components/ProductCard';
import type { CardProduct } from '@/lib/product-card';

/** Ids saved by WishlistHeart (objects), tolerating the older plain-id format. */
function savedIds(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem('makeup_wishlist') || '[]');
    return Array.isArray(saved) ? saved.map((item) => (typeof item === 'string' ? item : item?.id)).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export default function WishlistClient({ locale }: { locale: string }) {
  const isAr = locale !== 'en';
  const [products, setProducts] = useState<CardProduct[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getWishlistCards(savedIds())
      .then(setProducts)
      .catch(() => setFailed(true));

    // Un-hearting a card removes it from this page.
    const sync = () => {
      const ids = new Set(savedIds());
      setProducts((current) => current && current.filter((p) => ids.has(p.id)));
    };
    window.addEventListener('wishlist_updated', sync);
    return () => window.removeEventListener('wishlist_updated', sync);
  }, []);

  if (failed) {
    return (
      <div role="alert" className="rounded-3xl border border-line bg-surface p-10 text-center text-ink">
        {isAr ? 'ما قدرنا نحمّل قائمتك. جرّبي تحدّثي الصفحة.' : 'We could not load your wishlist. Please refresh.'}
      </div>
    );
  }

  if (products === null) {
    return (
      <div className="rounded-3xl border border-line bg-surface p-10 text-center text-ink-muted">
        {isAr ? 'عم نحمّل قائمتك...' : 'Loading your wishlist...'}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="rounded-3xl border border-line bg-surface p-16 text-center shadow-sm">
        <span aria-hidden="true" className="mb-6 block text-6xl text-brand/30">✦</span>
        <h2 className="mb-3 text-2xl font-bold text-ink">{isAr ? 'القائمة فارغة' : 'Your wishlist is empty'}</h2>
        <p className="mb-8 text-ink-muted">{isAr ? 'في كتير أشياء حلوة بتستناكي.' : 'Lots of lovely things are waiting for you.'}</p>
        <Link href={`/${locale}/shop`} className="btn-rawaq-primary">{isAr ? 'تسوّقي الآن' : 'Shop Now'}</Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} locale={locale} />
      ))}
    </div>
  );
}
