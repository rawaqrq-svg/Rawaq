import React from 'react';
import { requirePermission } from '@/lib/dal';
import { prisma } from '@/lib/db';
import { AdminSidebar } from '@/components/AdminSidebar';

import { getInventorySettings } from '@/actions/settings-crud';
import { AdminProductsClient } from './AdminProductsClient';
import { getVariantPricing } from '@/lib/product-pricing';


export default async function AdminProductsPage() {
  const session = await requirePermission('section:products');

  let products: any[] = [];
  let categories: any[] = [];
  let lowStockThreshold = 1;
  let loadError = '';
  try {
    const [inventorySettings, productRows, categoryRows] = await Promise.all([
      getInventorySettings(),
      prisma.product.findMany({ orderBy: { createdAt: 'desc' }, include: {
        category: true,
        images: { orderBy: { order: 'asc' } },
        variants: { include: { supplierOffers: { orderBy: [{ unitCost: 'asc' }, { createdAt: 'asc' }], include: { supplier: { select: { isActive: true } } } } } },
      } }),
      prisma.category.findMany(),
    ]);
    lowStockThreshold = inventorySettings.lowStockThreshold;
    products = productRows.map((product) => ({
      ...product,
      variants: product.variants.map(({ supplierOffers, ...variant }) => ({
        ...variant,
        pricing: getVariantPricing({ ...variant, supplierOffers }),
      })),
    }));
    categories = categoryRows;
  } catch (error) {
    console.error('Unable to load product administration:', error);
    loadError = 'تعذر تحميل بيانات المنتجات مؤقتاً. تم تسجيل الخطأ؛ حدّث الصفحة بعد لحظات.';
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-ivory-100)] md:flex-row" dir="rtl">
      <AdminSidebar employeeName={session.employee.name} roleName={session?.employee?.role?.name || "ADMIN"} />

      <main className="min-w-0 max-w-full flex-1 overflow-y-auto p-4 md:p-8 font-sans w-full max-w-full">
        {loadError && <div role="alert" className="mb-4 rounded border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800">{loadError}</div>}
        <AdminProductsClient 
          products={products} 

          adminId={session.employee.id} 
          categories={categories}
          lowStockThreshold={lowStockThreshold}
        />
      </main>
    </div>
  );
}
