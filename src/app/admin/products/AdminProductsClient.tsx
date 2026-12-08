'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { filsToDisplay } from '@/lib/money';
import type { VariantPricing } from '@/lib/product-pricing';

const money = (fils: number | null) =>
  fils === null ? <span className="text-zinc-400" title="لا يوجد مورد محدد لهذا الخيار">—</span> : filsToDisplay(fils, 'ar');

function Profit({ pricing }: { pricing: VariantPricing }) {
  const { platformProfitFils, supplierShareFils } = pricing;
  if (platformProfitFils === null) return money(null);
  return (
    <span
      className={platformProfitFils > 0 ? 'text-emerald-700' : 'text-red-700'}
      title={supplierShareFils ? `بعد خصم حصة المورد من الربح: ${filsToDisplay(supplierShareFils, 'ar')}` : undefined}
    >
      <bdi dir="ltr">{platformProfitFils < 0 ? '−' : ''}</bdi>{filsToDisplay(Math.abs(platformProfitFils), 'ar')}
    </span>
  );
}

/** One line per variant, same height in every column so the rows stay aligned. */
function VariantColumn({ variants, render }: { variants: any[]; render: (variant: any) => React.ReactNode }) {
  return (
    <td className="px-3 py-3 text-sm font-bold whitespace-nowrap">
      {variants.map(variant => <div key={variant.id} className="h-7 leading-7">{render(variant)}</div>)}
      {variants.length === 0 && <span className="text-xs text-zinc-400">—</span>}
    </td>
  );
}

export function AdminProductsClient({
  products,
  adminId,
  categories,
  lowStockThreshold = 5,
}: {
  products: any[];
  adminId: string;
  categories: any[];
  lowStockThreshold?: number;
}) {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Filter products by search (name & category)
  const filteredProducts = useMemo(() => {
    if (!search.trim()) return products;
    const lowerSearch = search.toLowerCase();
    return products.filter(
      p =>
        p.nameAr.toLowerCase().includes(lowerSearch) ||
        (p.nameEn && p.nameEn.toLowerCase().includes(lowerSearch)) ||
        (p.category?.name && p.category.name.toLowerCase().includes(lowerSearch))
    );
  }, [products, search]);

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredProducts.map(p => p.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  return (
    <div className="w-full flex flex-col gap-6 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-[var(--color-ivory-200)] pb-4">
        <div>
          <h1 className="text-3xl font-bold font-heading text-[#3F4832]">
            إدارة المنتجات والأسعار
          </h1>
          <p className="text-zinc-500 mt-1 text-sm">
            التحكم بكافة المنتجات، الخيارات، والأسعار • {products.length} منتج
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
          <input
            type="text"
            placeholder="بحث بالاسم أو التصنيف..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="border border-zinc-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#3F4832] w-full sm:w-64"
          />

          <Link
            href="/admin/products/new"
            className="bg-[#3F4832] hover:bg-[#2d3623] text-white px-6 py-2.5 rounded-lg font-bold transition-colors text-sm shadow-sm whitespace-nowrap text-center"
          >
            + إضافة منتج جديد
          </Link>
        </div>
      </div>

      <p className="-mt-3 text-xs text-zinc-500">
        ربح المنصة للقطعة = سعر البيع − سعر التكلفة − حصة المورد من الربح، قبل خصومات العروض والتوصيل. تظهر «—» عندما لا يكون للخيار مورد محدد.
      </p>

      <div className="space-y-3 md:hidden">
        {filteredProducts.map(product => (
          <article key={product.id} className="rounded-xl border border-[var(--color-ivory-200)] bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={selectedIds.includes(product.id)}
                onChange={() => toggleSelect(product.id)}
                aria-label={`تحديد ${product.nameAr}`}
                className="mt-1 h-4 w-4 shrink-0 rounded border-zinc-300 text-[#3F4832] focus:ring-[#3F4832]"
              />
              <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="truncate font-bold text-zinc-900">{product.nameAr}</h2>
                  <p className="truncate text-xs text-zinc-500">{product.category?.name || 'بدون تصنيف'}</p>
                </div>
                <span className={`shrink-0 rounded px-2 py-1 text-[10px] font-bold ${product.isVisible ? 'bg-green-100 text-green-800' : 'bg-zinc-100 text-zinc-600'}`}>
                  {product.isVisible ? 'نشط' : 'مخفي'}
                </span>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
              {(product.images || []).slice(0, 5).map((image: any, index: number) => (
                <img
                  key={image.id}
                  src={image.url.startsWith('local://') ? image.url.replace('local://', '/') : image.url}
                  alt={`${product.nameAr} ${index + 1}`}
                  loading="lazy"
                  className="h-14 w-14 shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 object-cover"
                />
              ))}
              {(!product.images || product.images.length === 0) && (
                <span className="flex h-14 items-center rounded-lg border border-dashed border-zinc-300 px-3 text-xs text-zinc-400">لا توجد صور</span>
              )}
              {product.images?.length > 5 && <span className="shrink-0 text-xs text-zinc-500">+{product.images.length - 5}</span>}
            </div>
            <div className="mt-3 space-y-2">
              {product.variants.map((variant: any) => (
                <div key={variant.id} className="rounded-lg bg-zinc-50 p-2">
                  <p className="text-xs font-bold text-[#2d3623]">{variant.name || variant.size}</p>
                  <dl className="mt-1 grid grid-cols-3 gap-1 text-center text-[11px] font-bold">
                    <div><dt className="font-normal text-zinc-500">التكلفة</dt><dd>{money(variant.pricing.costFils)}</dd></div>
                    <div><dt className="font-normal text-zinc-500">البيع</dt><dd>{money(variant.price)}</dd></div>
                    <div><dt className="font-normal text-zinc-500">ربح المنصة</dt><dd><Profit pricing={variant.pricing} /></dd></div>
                  </dl>
                </div>
              ))}
            </div>
            <Link href={`/admin/products/${product.id}`} className="mt-3 block rounded-lg bg-[#3F4832] px-4 py-2 text-center text-sm font-bold text-white">
              تعديل المنتج
            </Link>
          </article>
        ))}
        {filteredProducts.length === 0 && <p className="rounded-lg bg-white p-8 text-center text-sm text-zinc-500">لا توجد منتجات تطابق البحث.</p>}
      </div>

      <div className="hidden overflow-x-auto rounded-lg border border-[var(--color-ivory-200)] bg-white shadow-sm md:block">
        <div className="overflow-x-auto w-full max-w-[90vw] md:max-w-full pb-4">
          <table className="w-full text-right border-collapse min-w-[920px]">
            <thead className="bg-zinc-50 border-b border-zinc-200">
              <tr className="text-sm font-bold text-zinc-700">
                <th className="px-3 py-4 w-12 text-center">
                  <input
                    type="checkbox"
                    checked={filteredProducts.length > 0 && selectedIds.length === filteredProducts.length}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 text-[#3F4832] rounded border-zinc-300 focus:ring-[#3F4832]"
                  />
                </th>
                <th className="px-3 py-4 w-14">صورة</th>
                <th className="px-3 py-4">اسم المنتج</th>
                <th className="px-3 py-4">التصنيف</th>
                <th className="px-3 py-4 whitespace-nowrap">الخيار</th>
                <th className="px-3 py-4 whitespace-nowrap">سعر التكلفة</th>
                <th className="px-3 py-4 whitespace-nowrap">سعر البيع</th>
                <th className="px-3 py-4 whitespace-nowrap">ربح المنصة</th>
                <th className="px-3 py-4 whitespace-nowrap">الحالة</th>
                <th className="px-3 py-4 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredProducts.map(product => {
                const mainImage = product.images?.find((image: any) => image.isMain) || product.images?.[0];
                const isSelected = selectedIds.includes(product.id);

                return (
                  <tr
                    key={product.id}
                    className={`hover:bg-zinc-50/50 transition-colors text-zinc-700 ${
                      isSelected ? 'bg-blue-50/30' : ''
                    }`}
                  >
                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(product.id)}
                        className="w-4 h-4 text-[#3F4832] rounded border-zinc-300 focus:ring-[#3F4832]"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="w-12 h-12 rounded-lg border bg-zinc-50 overflow-hidden flex items-center justify-center">
                        {mainImage ? (
                          <img
                            src={
                              mainImage.url.startsWith('local://')
                                ? mainImage.url.replace('local://', '/')
                                : mainImage.url
                            }
                            alt={product.nameAr}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] text-zinc-400">بدون صورة</span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-bold text-zinc-900">{product.nameAr}</div>
                      <div className="text-xs text-zinc-400 font-normal">{product.nameEn}</div>
                    </td>
                    <td className="px-3 py-3 text-sm font-medium">{product.category?.name}</td>
                    <VariantColumn
                      variants={product.variants}
                      render={v => <span className="rounded bg-[var(--color-ivory-200)] px-2 py-0.5 text-xs text-[#2d3623]">{v.size || v.name}</span>}
                    />
                    <VariantColumn variants={product.variants} render={v => money(v.pricing.costFils)} />
                    <VariantColumn variants={product.variants} render={v => money(v.price)} />
                    <VariantColumn variants={product.variants} render={v => <Profit pricing={v.pricing} />} />
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-xs font-bold ${
                          product.isVisible ? 'bg-green-100 text-green-800' : 'bg-zinc-100 text-zinc-600'
                        }`}
                      >
                        {product.isVisible ? 'نشط' : 'مخفي'}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center text-sm font-bold">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="text-[#3F4832] hover:underline"
                      >
                        تعديل
                      </Link>
                    </td>
                  </tr>
                );
              })}

              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-6 py-16 text-center">
                    <p className="text-zinc-500 mb-4">لا توجد منتجات تطابق البحث.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
