'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import { WishlistHeart } from '@/components/WishlistHeart';
import { isRemoteMediaUrl } from '@/lib/media';
import { formatCardPrice, type CardProduct } from '@/lib/product-card';

const BUTTON =
  'flex h-11 w-full items-center justify-center whitespace-nowrap rounded-full bg-brand px-2 text-sm font-bold text-bg transition-colors hover:bg-brand-hover';

export function ProductCard({ product, locale, className = '' }: { product: CardProduct; locale: string; className?: string }) {
  const isAr = locale !== 'en';
  const name = isAr ? product.nameAr : product.nameEn;
  const href = `/${locale}/products/${product.slug}`;
  const [toast, setToast] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const addToCart = () => {
    const item = product.cartItem;
    if (!item) return;
    try {
      // Same shape as ProductVariantSelector writes
      const cart = JSON.parse(localStorage.getItem('makeup_cart') || '[]');
      const existing = cart.find((entry: { variantId: string }) => entry.variantId === item.variantId);
      if (existing) existing.quantity += 1;
      else cart.push({ productId: product.id, name, quantity: 1, ...item });
      localStorage.setItem('makeup_cart', JSON.stringify(cart));
      window.dispatchEvent(new Event('cart_updated'));
      setToast(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setToast(false), 2200);
    } catch (e) {
      console.error('Failed to add to cart', e);
    }
  };

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-[20px] border border-line bg-surface transition duration-300 hover:-translate-y-1 hover:border-brand ${className}`}
    >
      <Link href={href} className="flex flex-col">
        <div className="relative aspect-square w-full border-b border-line bg-surface">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={name}
              fill
              unoptimized={isRemoteMediaUrl(product.imageUrl)}
              sizes="(max-width: 640px) 48vw, (max-width: 1024px) 30vw, 270px"
              className="object-contain p-[12%]"
            />
          ) : (
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-4xl text-brand/30">✦</span>
          )}
        </div>
        <div className="flex flex-col px-3 pt-3 text-center sm:px-4">
          {product.categoryName && (
            <p className="truncate font-body text-[13px] font-medium text-brand">{product.categoryName}</p>
          )}
          <h3 className="mt-0.5 line-clamp-2 font-body text-base font-bold leading-snug text-ink transition-colors group-hover:text-brand">
            {name}
          </h3>
          {product.price > 0 && (
            <div className="mt-2 flex flex-wrap items-baseline justify-center gap-x-1.5">
              {product.hasPriceRange && (
                <span className="text-xs font-medium text-ink-muted">{isAr ? 'ابتداءً من' : 'From'}</span>
              )}
              <span className="whitespace-nowrap text-base font-bold text-ink">{formatCardPrice(product.price, isAr)}</span>
              {product.compareAt && (
                <span className="whitespace-nowrap text-sm text-ink-muted line-through">{formatCardPrice(product.compareAt, isAr)}</span>
              )}
            </div>
          )}
        </div>
      </Link>

      <div className="mt-auto p-3 sm:px-4 sm:pb-4">
        {product.cartItem ? (
          <button type="button" onClick={addToCart} className={BUTTON} aria-label={isAr ? `أضيفي ${name} للبقجة` : `Add ${name} to bundle`}>
            <span className="max-[379px]:hidden">{isAr ? 'أضيفي للبقجة' : 'Add to bundle'}</span>
            <span className="min-[380px]:hidden">{isAr ? 'للبقجة +' : 'Add +'}</span>
          </button>
        ) : (
          <Link href={href} className={BUTTON}>
            {product.choose === 'shade'
              ? isAr ? 'اختاري اللون' : 'Choose shade'
              : product.choose === 'size'
                ? isAr ? 'اختاري المقاس' : 'Choose size'
                : isAr ? 'شوفي التفاصيل' : 'View details'}
          </Link>
        )}
      </div>

      {/* Badges, top start */}
      <div className="pointer-events-none absolute start-2 top-2 z-10 flex flex-col items-start gap-1 text-[11px] font-bold">
        {product.discountPct > 0 && (
          <span className="rounded-full bg-accent px-2 py-0.5 text-ink">
            {isAr ? `خصم ${product.discountPct}%` : `${product.discountPct}% off`}
          </span>
        )}
        {product.isBestSeller && (
          <span className="rounded-full bg-brand px-2 py-0.5 text-bg">{isAr ? 'الأكثر طلباً' : 'Best seller'}</span>
        )}
        {product.isNew && <span className="rounded-full bg-olive px-2 py-0.5 text-bg">{isAr ? 'جديد' : 'New'}</span>}
      </div>

      <WishlistHeart
        className="absolute end-2 top-2 z-10"
        product={{
          id: product.id,
          nameAr: product.nameAr,
          nameEn: product.nameEn,
          slug: product.slug,
          imageUrl: product.imageUrl,
          price: product.price,
          stockStatus: product.price > 0 ? 'IN_STOCK' : 'OUT_OF_STOCK',
        }}
      />

      {/* Portal: the card's hover transform would otherwise trap a fixed element */}
      {toast &&
        createPortal(
          <div role="status" className="rawaq-toast !bottom-28">{isAr ? 'انضافت للبقجة 🤍' : 'Added to your bundle 🤍'}</div>,
          document.body,
        )}
    </article>
  );
}
