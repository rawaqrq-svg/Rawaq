'use server';

import { prisma } from '@/lib/db';
import { z } from 'zod';
import crypto from 'crypto';
import { calculateSupplierSplit, capPromotionDiscounts } from '@/lib/business-finance';
import { STORE_WHATSAPP_NUMBER } from '@/lib/contact';
import { sendTelegramNewOrderNotification } from '@/lib/telegram';
import { notificationService } from '@/services/notification-service';
import { getBackupConfig } from '../../scripts/backup/config';

import { checkoutSchema, cartItemsSchema } from '@/lib/schemas';
import { getOrCreateOrderInvoice } from '@/lib/invoices/invoice-service';
import { isMaintenanceEnabled, isStoreClosedFor, MAINTENANCE_MESSAGE_AR } from '@/lib/maintenance';
import { cookies } from 'next/headers';

// Used only when the CMS setting has not been configured yet. The persisted
// setting remains the primary source so the number can still be managed from
// the admin area without a deployment.
const FALLBACK_WHATSAPP_NUMBER = STORE_WHATSAPP_NUMBER;

async function buildOrderWhatsAppResponse(order: any, itemsOverride?: any[], isDuplicatePrevented = false) {
  const setting = await prisma.siteSettings.findUnique({ where: { key: 'whatsapp_number' } });
  let number = '';
  if (setting) {
    try {
      const config = JSON.parse(setting.value);
      number = config.number || '';
    } catch (e) {}
  }
  if (!number) number = FALLBACK_WHATSAPP_NUMBER;

  let msg = `مرحباً رَواق،\nأود تأكيد طلبي الجديد رقم: ${order.reference}\n\n`;
  msg += `الاسم: ${order.customerName}\n`;
  msg += `رقم الهاتف: ${order.customerPhone}\n`;
  if (order.shippingZoneNameSnapshot) {
    msg += `منطقة التوصيل: ${order.shippingZoneNameSnapshot}\n`;
  }
  if (order.notes && order.notes.includes('العنوان:')) {
    const addressLines = order.notes.split('\n').filter((l: string) => l.startsWith('العنوان:'));
    if (addressLines.length > 0) {
      msg += `${addressLines[0]}\n`;
    }
  }
  msg += `\nتفاصيل الطلب:\n`;

  const items = itemsOverride || order.items || [];
  for (const it of items) {
    msg += `- ${it.name} (${it.size}) x${it.quantity} = ${(it.total / 1000).toFixed(3)} د.أ${it.isGift ? ' — هدية مجانية' : ''}\n`;
  }

  if (order.discountAmount > 0) {
    msg += `\nالخصم: ${(order.discountAmount / 1000).toFixed(3)} د.أ${order.couponCodeSnapshot ? ` (${order.couponCodeSnapshot})` : ''}\n`;
  }
  msg += `\nرسوم التوصيل: ${(order.shippingCost / 1000).toFixed(3)} د.أ\n`;
  msg += `الإجمالي: ${(order.totalAmount / 1000).toFixed(3)} د.أ\n\n`;
  msg += `شكراً لكم.`;

  let secureToken = '';
  try {
    const inv = await getOrCreateOrderInvoice(order.id);
    if (inv?.secureToken) secureToken = inv.secureToken;
  } catch (e) {
    console.error('Invoice creation on checkout:', e);
  }

  const encodedMsg = encodeURIComponent(msg);
  return {
    success: true,
    reference: order.reference,
    orderId: order.id,
    secureToken: secureToken || order.reference,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    totalAmount: order.totalAmount,
    isDuplicatePrevented,
    whatsappUrl: `https://wa.me/${number}?text=${encodedMsg}`
  };
}

export async function processCheckout(prevState: any, formData: FormData) {
  // cookies() is only needed while the store is closed, to let signed-in staff test it.
  if (await isMaintenanceEnabled({ fresh: true })
    && await isStoreClosedFor((await cookies()).get('makeup_session')?.value)) {
    return { error: MAINTENANCE_MESSAGE_AR };
  }

  const parsed = checkoutSchema.safeParse(Object.fromEntries(formData));
  
  if (!parsed.success) {
    return { error: 'يرجى التحقق من المدخلات' };
  }

  const rawTerms = formData.get('termsAccepted');
  if (rawTerms !== 'true' && rawTerms !== 'on') {
    return { error: 'يجب الموافقة على شروط وأحكام الشراء وسياسة الاستبدال والإرجاع للمتابعة وإتمام الطلب.' };
  }

  const { customerName, customerPhone, addressStreet, addressBuilding, addressApartment, shippingZoneId, couponCode, giftVariantId: requestedGiftVariantId, idempotencyKey, items: itemsJson } = parsed.data;
  
  let parsedItems: { productId: string; variantId: string; quantity: number }[];
  try {
    const parsedCart = cartItemsSchema.safeParse(JSON.parse(itemsJson));
    if (!parsedCart.success) throw new Error();
    const merged = new Map<string, { productId: string; variantId: string; quantity: number }>();
    for (const item of parsedCart.data) {
      const key = `${item.productId}:${item.variantId}`;
      const existing = merged.get(key);
      const quantity = (existing?.quantity ?? 0) + item.quantity;
      if (quantity > 100) throw new Error();
      merged.set(key, { ...item, quantity });
    }
    parsedItems = Array.from(merged.values());
  } catch (e) {
    return { error: 'السلة فارغة أو غير صالحة' };
  }

  // الطبقة 1: فحص مفتاح منع التكرار الفريد (Client Idempotency Key)
  if (idempotencyKey) {
    const existing = await prisma.order.findUnique({
      where: { idempotencyKey },
      include: { items: true },
    });
    if (existing) {
      console.log(`[Checkout Idempotency] Request matched existing order ${existing.reference}. Returning order.`);
      return buildOrderWhatsAppResponse(existing, undefined, true);
    }
  }

  // الطبقة 2: حماية من الإغراق ومعدل الطلبات المشبوه (Rate Limiting: Max 5 orders per 15 mins per phone)
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
  const recentOrdersCount = await prisma.order.count({
    where: {
      customerPhone,
      createdAt: { gte: fifteenMinutesAgo },
    },
  });

  if (recentOrdersCount >= 5) {
    return {
      error: 'تم تسجيل عدة طلبات مؤخراً من هذا الرقم. لحمايتكِ، يرجى الانتظار قليلاً قبل إرسال طلب جديد أو التواصل مع إدارة رَواق مباشرة.',
    };
  }

  // الطبقة 3: حماية السلة المتطابقة والطلبات قيد المراجعة (Anti-Duplicate Matching Cart: 30 Minutes Window)
  // إذا كان لدى الزبونة طلب نشط قيد المراجعة من نفس رقم الهاتف خلال 30 دقيقة:
  // يتم فحص وجود طلب مماثل، وعند التطابق يُعاد الطلب النشط لحماية الزبونة من الازدواجية
  const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
  const activeOrder = await prisma.order.findFirst({
    where: {
      customerPhone,
      status: { in: ['AWAITING_WHATSAPP', 'PENDING'] },
      createdAt: { gte: thirtyMinutesAgo },
    },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });

  if (activeOrder) {
    // تحقق من تطابق عدد المنتجات ومجموع العناصر
    const activeItemCount = activeOrder.items.reduce((s, it) => s + it.quantity, 0);
    const incomingItemCount = parsedItems.reduce((s, it) => s + it.quantity, 0);

    if (activeItemCount === incomingItemCount) {
      console.log(
        `[Checkout Protection] Active matching order #${activeOrder.reference} found for ${customerPhone}. Returning existing order.`
      );
      return buildOrderWhatsAppResponse(activeOrder, undefined, true);
    }
  }

  // 1. جلب كل التباينات دفعة واحدة (إصلاح N+1 queries)
  const variantIds = parsedItems.map((item: { variantId: string }) => item.variantId);
  const variants = await prisma.productVariant.findMany({
    where: { id: { in: variantIds }, isActive: true },
    include: {
      product: { select: { nameAr: true, nameEn: true, id: true, categoryId: true } },
      supplierOffers: {
        include: { supplier: { select: { id: true, name: true, isActive: true } } },
        orderBy: [{ unitCost: 'asc' }, { createdAt: 'asc' }],
      },
    },
  });

  // إنشاء Map سريع للبحث
  const variantMap = new Map(variants.map(v => [v.id, v]));

  let totalAmount = 0;
  const orderItemsData: {
    productId: string;
    variantId: string;
    sku: string;
    name: string;
    size: string;
      quantity: number;
      unitPrice: number;
      total: number;
      discountAmountSnapshot: number;
      supplierOfferIdSnapshot: string | null;
      supplierIdSnapshot: string | null;
      supplierNameSnapshot: string | null;
      unitCostSnapshot: number | null;
      supplierProfitShareBpsSnapshot: number | null;
      supplierAmountSnapshot: number | null;
      platformProductProfitSnapshot: number | null;
      isGift: boolean;
  }[] = [];

  for (const item of parsedItems) {
    const { productId, variantId, quantity } = item;

    if (quantity <= 0) continue;

    const variant = variantMap.get(variantId);

    if (!variant || variant.productId !== productId) {
      return { error: 'أحد المنتجات غير متوفر' };
    }
    if (!variant.isActive) return { error: `${variant.product.nameAr} غير متوفر حالياً` };

    const unitPrice = variant.price;
    const total = unitPrice * quantity;
    totalAmount += total;
    const offer = variant.inventorySource === 'SUPPLIER'
      ? variant.supplierOffers.find(candidate => candidate.isActive && candidate.supplier.isActive) ?? null
      : null;
    if (variant.inventorySource === 'SUPPLIER' && !offer) return { error: 'المورد المحدد لهذا المنتج غير متاح حالياً.' };
    const unitCost = offer?.unitCost ?? null;
    const profitMarginBps = offer?.supplierProfitShareBps ?? 0;
    const supplierSplit = unitCost === null ? null : calculateSupplierSplit(total, unitCost * quantity, profitMarginBps);
    const productMargin = supplierSplit?.profitBeforeShare ?? null;
    const supplierAmount = offer && supplierSplit ? supplierSplit.supplierProfitShare : null;

    orderItemsData.push({
      productId: variant.productId,
      variantId: variant.id,
      sku: variant.sku,
      name: variant.product.nameAr,
      size: variant.size,
      quantity,
      unitPrice,
      total,
      discountAmountSnapshot: 0,
      supplierOfferIdSnapshot: offer?.id ?? null,
      supplierIdSnapshot: offer?.supplierId ?? null,
      supplierNameSnapshot: offer?.supplier.name ?? null,
      unitCostSnapshot: unitCost,
      supplierProfitShareBpsSnapshot: profitMarginBps,
      supplierAmountSnapshot: supplierAmount,
      platformProductProfitSnapshot: productMargin !== null && supplierAmount !== null
        ? productMargin - supplierAmount
        : null,
      isGift: false,
    });
  }

  if (orderItemsData.length === 0) return { error: 'السلة فارغة أو غير صالحة' };

  // فرض الحد الأدنى للطلب: 5 دنانير أردنية (5000 فلس)
  const MIN_ORDER_AMOUNT_FILS = 5000;
  if (totalAmount < MIN_ORDER_AMOUNT_FILS) {
    return { error: 'الحد الأدنى للطلب هو 5 د.أ (يرجى إضافة المزيد من المنتجات إلى سلتك لإتمام الطلب).' };
  }

  const now = new Date();
  const rewardRules = await prisma.rewardRule.findMany({
    where: { isActive: true, minimumAmount: { lte: totalAmount }, AND: [
      { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
      { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      { OR: [{ usageLimit: null }, { usageCount: { lt: 2147483647 } }] },
    ] },
    orderBy: [{ priority: 'desc' }, { minimumAmount: 'desc' }],
  });
  const availableRewards = rewardRules.filter(rule => rule.usageLimit === null || rule.usageCount < rule.usageLimit);
  const freeDeliveryReward = availableRewards.find(rule => rule.rewardType === 'FREE_DELIVERY') ?? null;
  let freeGiftReward: (typeof availableRewards)[number] | null = availableRewards.filter(rule => rule.rewardType === 'FREE_PRODUCT').sort((a, b) => b.minimumAmount - a.minimumAmount || b.priority - a.priority)[0] ?? null;
  const reward = availableRewards.filter(rule => rule.rewardType !== 'FREE_DELIVERY' && rule.rewardType !== 'FREE_PRODUCT').sort((a, b) => {
    const amountA = a.rewardType === 'PERCENT' ? totalAmount * Math.min(a.rewardValue, 100) / 100 : Math.min(totalAmount, a.rewardValue);
    const amountB = b.rewardType === 'PERCENT' ? totalAmount * Math.min(b.rewardValue, 100) / 100 : Math.min(totalAmount, b.rewardValue);
    return amountB - amountA || b.priority - a.priority;
  })[0] ?? null;
  let rewardDiscount = 0;
  if (reward?.rewardType === 'PERCENT') rewardDiscount = Math.floor(totalAmount * Math.min(reward.rewardValue, 100) / 100);
  if (reward?.rewardType === 'FIXED') rewardDiscount = Math.min(totalAmount, reward.rewardValue);

  let giftVariant: any = null;
  let giftNameSnapshot: string | null = null;
  if (freeGiftReward) {
    let configuredGiftIds: string[];
    try {
      const parsedIds: unknown = JSON.parse(freeGiftReward.giftVariantIds);
      if (!Array.isArray(parsedIds) || parsedIds.some(id => typeof id !== 'string')) throw new Error('invalid gift ids');
      configuredGiftIds = [...new Set(parsedIds as string[])];
    } catch { configuredGiftIds = []; }
    const availableGiftVariants = configuredGiftIds.length ? await prisma.productVariant.findMany({
      where: { id: { in: configuredGiftIds }, isActive: true, product: { isVisible: true } },
      select: { id: true },
    }) : [];
    if (!availableGiftVariants.length) freeGiftReward = null;
    if (freeGiftReward) {
    const availableGiftIds = availableGiftVariants.map(variant => variant.id);
    const chosenGiftId = freeGiftReward.giftSelectionMode === 'CUSTOMER_CHOICE' ? requestedGiftVariantId : availableGiftIds.find(id => configuredGiftIds.includes(id));
    if (freeGiftReward.giftSelectionMode === 'CUSTOMER_CHOICE' && !chosenGiftId) return { error: 'اختاري الهدية المؤهلة قبل تأكيد الطلب.' };
    if (!chosenGiftId || !availableGiftIds.includes(chosenGiftId)) return { error: 'الهدية التي اخترتِها لم تعد متاحة، حدّثي الصفحة واختاري هدية أخرى.' };
    giftVariant = await prisma.productVariant.findFirst({
      where: { id: chosenGiftId, isActive: true, product: { isVisible: true } },
      include: { product: { select: { id: true, nameAr: true, nameEn: true, categoryId: true } }, supplierOffers: { include: { supplier: { select: { id: true, name: true, isActive: true } } }, orderBy: [{ unitCost: 'asc' }, { createdAt: 'asc' }] } },
    });
    if (!giftVariant) return { error: 'الهدية التي اخترتِها لم تعد متاحة، حدّثي الصفحة واختاري هدية أخرى.' };
    if (giftVariant.inventorySource === 'SUPPLIER' && !giftVariant.supplierOffers.some((offer: any) => offer.isActive && offer.supplier.isActive)) return { error: 'الهدية المختارة غير متوفرة حالياً.' };
    giftNameSnapshot = `${giftVariant.product.nameAr} · ${giftVariant.size}`;
    }
  }

  const marketingSettingsRow = await prisma.siteSettings.findUnique({ where: { key: 'marketing_settings' } });
  let allowNegativeMarginPromotions = false;
  if (marketingSettingsRow) {
    try { allowNegativeMarginPromotions = JSON.parse(marketingSettingsRow.value)?.allowNegativeMarginPromotions === true; } catch {}
  }
  const knownMarginBudget = orderItemsData.reduce((sum, item) => sum + (item.unitCostSnapshot === null
    ? 0 : Math.max(0, item.total - item.unitCostSnapshot * item.quantity)), 0);
  if (!allowNegativeMarginPromotions) rewardDiscount = capPromotionDiscounts(rewardDiscount, 0, knownMarginBudget).reward;

  let couponDiscount = 0;
  let couponFreeDelivery = false;
  const coupon = couponCode
    ? await prisma.coupon.findUnique({ where: { code: couponCode.toUpperCase() }, include: { targets: true } })
    : null;
  const customerKey = crypto.createHash('sha256').update(customerPhone.replace(/\D/g, '')).digest('hex');
  if (couponCode) {
    const invalid = !coupon || !coupon.isActive ||
      (coupon.startsAt !== null && coupon.startsAt > now) ||
      (coupon.endsAt !== null && coupon.endsAt < now) ||
      totalAmount < (coupon?.minimumOrderAmount ?? 0) ||
      (coupon?.usageLimit !== null && coupon?.usageLimit !== undefined && coupon.usageCount >= coupon.usageLimit);
    if (invalid || !coupon) return { error: 'رمز الخصم غير صالح أو منتهي الصلاحية' };
    if (coupon.perCustomerLimit !== null) {
      const customerUses = await prisma.couponRedemption.count({ where: { couponId: coupon.id, customerKey, isVoided: false } });
      if (customerUses >= coupon.perCustomerLimit) return { error: 'تم استخدام هذا الرمز الحد الأقصى المسموح به لهذا العميل' };
    }
    const allowedTargets = coupon.targets;
    const eligible = orderItemsData.filter(item => allowedTargets.length === 0 || allowedTargets.some(target =>
      (target.targetType === 'PRODUCT' && target.targetId === item.productId) ||
      (target.targetType === 'CATEGORY' && target.targetId === variantMap.get(item.variantId)?.product.categoryId) ||
      // Brand targeting is unavailable until the Brand relation is added to
      // the deployed schema. Existing brand-only coupons therefore do not
      // silently apply to unrelated products.
      (target.targetType === 'BRAND' && false)
    ));
    const eligibleTotal = eligible.reduce((sum, item) => sum + item.total, 0);
    if (eligibleTotal <= 0) return { error: 'هذا الرمز لا ينطبق على منتجات السلة' };
    if (coupon.discountType === 'PERCENT') couponDiscount = Math.floor(eligibleTotal * Math.min(coupon.discountValue, 100) / 100);
    if (coupon.discountType === 'FIXED') couponDiscount = Math.min(eligibleTotal, coupon.discountValue);
    if (coupon.maximumDiscount !== null) couponDiscount = Math.min(couponDiscount, coupon.maximumDiscount);
    if (coupon.discountType === 'FREE_DELIVERY') couponFreeDelivery = true;
    // Rewards are allocated across all lines before coupon discounts. A coupon
    // scoped to a subset must be capped by the value left on those eligible
    // lines, otherwise the order line snapshots can exceed the customer total.
    const eligibleValueAfterReward = Math.max(0, eligibleTotal - Math.floor(rewardDiscount * eligibleTotal / totalAmount));
    couponDiscount = Math.min(couponDiscount, eligibleValueAfterReward, totalAmount - rewardDiscount);
    if (!allowNegativeMarginPromotions && coupon.discountType !== 'FREE_DELIVERY' && couponDiscount > 0) {
      const marginSafeCoupon = capPromotionDiscounts(rewardDiscount, couponDiscount, knownMarginBudget).coupon;
      if (marginSafeCoupon === 0) return { error: 'لا يمكن تطبيق الخصم قبل تسجيل تكلفة شراء المنتجات.' };
      couponDiscount = marginSafeCoupon;
    }
  }


  // Calculate Shipping from DB
  let shippingCost = 0;
  let actualDeliveryCost: number | null = null;
  let zoneName = 'غير محدد';
  let zoneFreeThreshold: number | null = null;
  
  if (shippingZoneId) {
    const zone = await prisma.shippingZone.findUnique({
      where: { id: shippingZoneId }
    });
    if (zone && zone.isEnabled) {
      shippingCost = zone.fee ?? 3000;
      actualDeliveryCost = zone.actualDeliveryCost ?? 2000;
      zoneName = zone.nameAr;
      zoneFreeThreshold = zone.freeShippingThreshold;
    } else {
      // Unrecognized or disabled shipping zone: Flag for admin review
      return { error: 'منطقة التوصيل المحددة غير صالحة' };
    }
  } else {
    // If no shipping zone is supplied: Shipping cost remains 0 and flags for admin review
    return { error: 'يرجى تحديد منطقة التوصيل' };
  }

  const rewardFreeShipping = !!freeDeliveryReward || (zoneFreeThreshold !== null && totalAmount >= zoneFreeThreshold);
  if (rewardFreeShipping || couponFreeDelivery) shippingCost = 0;
  let totalDiscount = rewardDiscount + couponDiscount;
  const rewardLineShares = orderItemsData.map(item => Math.floor(rewardDiscount * item.total / totalAmount));
  if (rewardLineShares.length) rewardLineShares[rewardLineShares.length - 1] += rewardDiscount - rewardLineShares.reduce((sum, value) => sum + value, 0);
  const eligibleCouponIndices = orderItemsData.map((item, index) => ({ item, index })).filter(({ item }) =>
    !coupon || coupon.targets.length === 0 || coupon.targets.some(target =>
      (target.targetType === 'PRODUCT' && target.targetId === item.productId) ||
      (target.targetType === 'CATEGORY' && target.targetId === variantMap.get(item.variantId)?.product.categoryId) ||
      (target.targetType === 'BRAND' && false)
    )
  ).map(({ index }) => index);
  const lastCouponEligibleIndex = eligibleCouponIndices.at(-1);
  let rewardDiscountAllocated = 0;
  let couponDiscountAllocated = 0;
  let appliedRewardDiscount = 0;
  let appliedCouponDiscount = 0;
  const eligibleCouponAfterReward = orderItemsData.reduce((sum, item) => {
    const eligible = !coupon || coupon.targets.length === 0 || coupon.targets.some(target =>
      (target.targetType === 'PRODUCT' && target.targetId === item.productId) ||
      (target.targetType === 'CATEGORY' && target.targetId === variantMap.get(item.variantId)?.product.categoryId) ||
      (target.targetType === 'BRAND' && false)
    );
    const rewardLine = Math.floor(rewardDiscount * item.total / totalAmount);
    return sum + (eligible ? item.total - rewardLine : 0);
  }, 0);
  orderItemsData.forEach((item, index) => {
    const beforeDiscount = item.total;
    const itemRewardDiscount = Math.min(beforeDiscount, rewardLineShares[index]);
    rewardDiscountAllocated += itemRewardDiscount;
    const eligible = !coupon || coupon.targets.length === 0 || coupon.targets.some(target =>
      (target.targetType === 'PRODUCT' && target.targetId === item.productId) ||
      (target.targetType === 'CATEGORY' && target.targetId === variantMap.get(item.variantId)?.product.categoryId) ||
      (target.targetType === 'BRAND' && false)
    );
    const couponBase = eligible ? beforeDiscount - itemRewardDiscount : 0;
    const couponLineDiscount = !coupon || coupon.discountType === 'FREE_DELIVERY' || !eligible ? 0
      : index === lastCouponEligibleIndex
        ? Math.min(couponBase, couponDiscount - couponDiscountAllocated)
        : eligibleCouponAfterReward > 0 ? Math.floor(couponDiscount * couponBase / eligibleCouponAfterReward) : 0;
    couponDiscountAllocated += couponLineDiscount;
    const marginCap = allowNegativeMarginPromotions || item.unitCostSnapshot === null
      ? (allowNegativeMarginPromotions ? beforeDiscount : 0)
      : Math.max(0, beforeDiscount - item.unitCostSnapshot * item.quantity);
    const appliedRewardLine = Math.min(itemRewardDiscount, marginCap);
    const appliedCouponLine = Math.min(couponLineDiscount, Math.max(0, marginCap - appliedRewardLine));
    appliedRewardDiscount += appliedRewardLine;
    appliedCouponDiscount += appliedCouponLine;
    const lineDiscount = appliedRewardLine + appliedCouponLine;
    item.discountAmountSnapshot = lineDiscount;
    item.total = beforeDiscount - lineDiscount;
    item.supplierAmountSnapshot = item.unitCostSnapshot === null ? null
      : Math.floor(Math.max(0, item.total - item.unitCostSnapshot * item.quantity) * (item.supplierProfitShareBpsSnapshot ?? 0) / 10000);
    item.platformProductProfitSnapshot = item.unitCostSnapshot === null ? null
      : item.total - item.unitCostSnapshot * item.quantity - (item.supplierAmountSnapshot ?? 0);
  });

  let giftOffer: any = null;
  if (giftVariant) {
    giftOffer = giftVariant.inventorySource === 'SUPPLIER'
      ? giftVariant.supplierOffers?.find((offer: any) => offer.isActive && offer.supplier.isActive) ?? null
      : null;
    orderItemsData.push({
      productId: giftVariant.productId,
      variantId: giftVariant.id,
      sku: giftVariant.sku,
      name: giftVariant.product.nameAr,
      size: giftVariant.size,
      quantity: 1,
      unitPrice: 0,
      total: 0,
      discountAmountSnapshot: 0,
      supplierOfferIdSnapshot: giftOffer?.id ?? null,
      supplierIdSnapshot: giftOffer?.supplierId ?? null,
      supplierNameSnapshot: giftOffer?.supplier.name ?? null,
      unitCostSnapshot: giftOffer?.unitCost ?? null,
      supplierProfitShareBpsSnapshot: giftOffer?.supplierProfitShareBps ?? 0,
      supplierAmountSnapshot: 0,
      platformProductProfitSnapshot: giftOffer ? -giftOffer.unitCost : null,
      isGift: true,
    });
  }

  rewardDiscount = appliedRewardDiscount;
  couponDiscount = appliedCouponDiscount;
  totalDiscount = rewardDiscount + couponDiscount;

  const netProductTotal = Math.max(0, totalAmount - totalDiscount);
  const grandTotal = netProductTotal + shippingCost;
  const detailedAddress = addressBuilding?.trim()
    ? `العنوان: ${addressStreet.trim()}، البناية (${addressBuilding.trim()})${addressApartment?.trim() ? `، الشقة/الطابق (${addressApartment.trim()})` : ''}`
    : addressStreet.trim();

  // 2. Create AWAITING_WHATSAPP order inside a transaction
  const reference = `ORD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  let order;
  try {
  order = await prisma.$transaction(async (tx) => {
    const newOrder = await tx.order.create({
      data: {
        reference,
        customerName,
        customerPhone,
        status: 'AWAITING_WHATSAPP',
        totalAmount: grandTotal,
        shippingCost,
        actualDeliveryCost,
        discountAmount: totalDiscount,
        couponDiscount,
        rewardDiscount,
        couponCodeSnapshot: coupon?.code ?? null,
        rewardNameSnapshot: [freeDeliveryReward?.name, rewardDiscount > 0 ? reward?.name : null, freeGiftReward?.name].filter(Boolean).join(' + ') || null,
        shippingZoneNameSnapshot: zoneName,
        notes: `${detailedAddress}\n[إقرار وموافقة إلكترونية موثقة]: تم قبول الشروط والأحكام وسياسة الإرجاع والاستبدال (إصدار JO-2026-v1.0) في ${new Date().toISOString()}`,
        idempotencyKey: idempotencyKey || undefined,
        telegramStatus: 'PENDING',
        deliveryJob: {
          create: {
            recipientName: customerName,
            recipientPhone: customerPhone,
            city: zoneName,
            area: addressStreet || zoneName,
            addressDetails: detailedAddress,
            codAmountToCollect: grandTotal,
            isCodCollected: false,
          }
        },
        items: {
          create: orderItemsData
        },
        statusHistory: {
          create: {
            status: 'AWAITING_WHATSAPP',
            notes: `Order initiated via Web Checkout. Zone: ${zoneName}. ${detailedAddress}`
          }
        }
      }
    });
    if (coupon) {
      if (coupon.perCustomerLimit !== null) {
        const priorUses = await tx.couponRedemption.count({ where: { couponId: coupon.id, customerKey, isVoided: false } });
        if (priorUses >= coupon.perCustomerLimit) throw new Error('تم استخدام هذا الرمز الحد الأقصى المسموح به لهذا العميل');
      }
      const claimed = await tx.coupon.updateMany({
        where: { id: coupon.id, isActive: true, ...(coupon.usageLimit === null ? {} : { usageCount: { lt: coupon.usageLimit } }) },
        data: { usageCount: { increment: 1 } },
      });
      if (claimed.count !== 1) throw new Error('انتهى عدد مرات استخدام الرمز');
      await tx.couponRedemption.create({ data: { couponId: coupon.id, orderId: newOrder.id, customerKey, amount: couponDiscount } });
    }
    for (const appliedReward of [freeDeliveryReward, rewardDiscount > 0 ? reward : null, freeGiftReward].filter((rule): rule is NonNullable<typeof rule> => rule !== null)) {
      if (appliedReward.usageLimit !== null) {
        const claimed = await tx.rewardRule.updateMany({
          where: { id: appliedReward.id, isActive: true, usageCount: { lt: appliedReward.usageLimit } },
          data: { usageCount: { increment: 1 } },
        });
        if (claimed.count !== 1) throw new Error('انتهى عدد مرات استخدام المكافأة');
      }
      await tx.rewardRedemption.create({ data: {
        rewardRuleId: appliedReward.id,
        orderId: newOrder.id,
        amount: appliedReward.rewardType === 'FIXED' ? Math.min(totalAmount, appliedReward.rewardValue) : appliedReward.rewardType === 'PERCENT' ? rewardDiscount : appliedReward.rewardType === 'FREE_PRODUCT' ? giftVariant?.price ?? 0 : 0,
        giftVariantId: appliedReward.rewardType === 'FREE_PRODUCT' ? giftVariant?.id ?? null : null,
        giftNameSnapshot: appliedReward.rewardType === 'FREE_PRODUCT' ? giftNameSnapshot : null,
      } });
    }
    return newOrder;
  }, { isolationLevel: 'Serializable' });
  } catch (error) {
    console.error('Checkout error:', error);
    return { error: 'تعذر حفظ الطلب، يرجى المحاولة مجدداً' };
  }

  // 3. إرسال إشعار فوري موثوق للإدارة عبر تيليجرام وتوثيق الحالة في قاعدة البيانات
  try {
    const tgResult = await sendTelegramNewOrderNotification({
      reference: order.reference,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      zoneName,
      address: detailedAddress,
      totalAmount: order.totalAmount,
      shippingCost: order.shippingCost,
      discountAmount: order.discountAmount,
      items: orderItemsData.map((it) => ({
        name: it.name,
        size: it.size,
        quantity: it.quantity,
        total: it.total,
        isGift: it.isGift,
      })),
    });

    if (tgResult.success) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          telegramStatus: 'SENT',
          telegramSentAt: new Date(),
          telegramError: null,
        },
      });
    } else {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          telegramStatus: 'FAILED',
          telegramError: tgResult.error || 'فشل إرسال إشعار تيليجرام',
        },
      });
    }
  } catch (err: any) {
    console.error('[Checkout Telegram Notification] Non-blocking error:', err);
    await prisma.order.update({
      where: { id: order.id },
      data: {
        telegramStatus: 'FAILED',
        telegramError: err.message || 'خطأ غير متوقع في تيليجرام',
      },
    }).catch(() => {});
  }

  // 4. إرسال إشعار فوري موثوق للإدارة عبر Resend بالهوية الرسمية لرَواق
  try {
    const backupCfg = getBackupConfig();
    const adminOrderUrl = `${backupCfg.appUrl}/admin/orders?search=${encodeURIComponent(order.reference)}`;
    await notificationService.notifyNewOrder({
      reference: order.reference,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      city: zoneName,
      addressDetails: detailedAddress,
      paymentMethod: 'الدفع عند الاستلام',
      status: 'بانتظار المراجعة',
      items: orderItemsData.map((it) => ({
        name: it.size ? `${it.name} (${it.size})` : it.name,
        quantity: it.quantity,
        priceFils: it.unitPrice,
      })),
      subtotalFils: order.totalAmount - order.shippingCost + (order.discountAmount || 0),
      deliveryFils: order.shippingCost,
      discountFils: order.discountAmount || 0,
      totalFils: order.totalAmount,
      adminOrderUrl,
    });
  } catch (resendErr: any) {
    console.error('[Checkout Resend Notification] Non-blocking error:', resendErr);
  }

  return buildOrderWhatsAppResponse(order, orderItemsData);
}
