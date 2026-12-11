'use client';

import React, { useTransition, useState } from 'react';
import { createBrand } from '@/actions/brands';
import { useRouter } from 'next/navigation';

export function BrandNewForm({ products = [] }: { products?: { id: string, nameAr: string, nameEn: string, brand?: { nameAr: string } | null }[] }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = products.filter(p => 
    p.nameAr.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.nameEn.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.append('isVisible', 'true');
    
    startTransition(async () => {
      const res = await createBrand(formData);
      if (res.success) {
        alert('تمت إضافة الماركة بنجاح');
        (e.target as HTMLFormElement).reset();
        router.refresh();
      } else {
        alert(res.error || 'حدث خطأ أثناء إضافة الماركة');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg border border-[var(--color-ivory-200)] shadow-sm h-fit">
      <h3 className="text-lg font-bold text-brand mb-4 border-b pb-2">
        إضافة ماركة جديدة
      </h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">شعار الماركة</label>
          <input 
            type="file" 
            name="image"
            accept="image/*"
            className="w-full border border-zinc-200 rounded px-3 py-2 text-sm bg-white outline-none focus:border-brand-hover"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">الاسم بالعربية (مطلوب)</label>
          <input 
            type="text" 
            name="nameAr"
            required
            placeholder="مثال: لوريال"
            className="w-full border border-zinc-200 rounded px-3 py-2 text-sm bg-white outline-none focus:border-brand-hover"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">الاسم بالإنجليزية (مطلوب)</label>
          <input 
            type="text" 
            name="nameEn"
            required
            placeholder="مثال: L'Oreal"
            className="w-full border border-zinc-200 rounded px-3 py-2 text-sm bg-white outline-none focus:border-brand-hover"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">وصف الماركة</label>
          <textarea 
            name="description"
            rows={3}
            placeholder="وصف عن الماركة..."
            className="w-full border border-zinc-200 rounded px-3 py-2 text-sm bg-white outline-none focus:border-brand-hover"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">تحديد منتجات للماركة (اختياري)</label>
          <input
            type="text"
            placeholder="البحث عن منتج..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full mb-2 border border-zinc-200 rounded px-3 py-1.5 text-sm bg-white outline-none focus:border-brand-hover"
          />
          <div className="max-h-48 overflow-y-auto border border-zinc-200 rounded p-2 text-sm bg-zinc-50 space-y-1">
            {filteredProducts.map(p => (
              <label key={p.id} className="flex items-center gap-2 p-1.5 hover:bg-zinc-100 rounded cursor-pointer">
                <input type="checkbox" name="productIds" value={p.id} className="w-4 h-4 rounded text-brand focus:ring-brand" />
                <span className="flex-1 truncate text-zinc-700 font-medium">{p.nameAr}</span>
                {p.brand && (
                  <span className="text-[10px] text-zinc-500 bg-zinc-200 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                    {p.brand.nameAr}
                  </span>
                )}
              </label>
            ))}
            {filteredProducts.length === 0 && (
              <div className="text-xs text-zinc-500 text-center py-4">لا توجد منتجات مطابقة</div>
            )}
          </div>
        </div>
        <button 
          type="submit"
          disabled={isPending} 
          className="w-full bg-brand text-white py-2.5 rounded font-bold text-sm hover:bg-brand-hover disabled:opacity-50 transition-colors"
        >
          {isPending ? 'جاري الإضافة...' : 'إضافة ماركة'}
        </button>
      </div>
    </form>
  );
}
