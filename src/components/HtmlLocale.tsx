'use client';

import { useEffect } from 'react';

/**
 * The root layout renders <html lang="ar" dir="rtl"> and cannot see the locale
 * segment, so the storefront syncs the document element after hydration.
 */
export function HtmlLocale({ locale }: { locale: string }) {
  useEffect(() => {
    const root = document.documentElement;
    const isEn = locale === 'en';
    root.lang = isEn ? 'en' : 'ar';
    root.dir = isEn ? 'ltr' : 'rtl';
    return () => {
      root.lang = 'ar';
      root.dir = 'rtl';
    };
  }, [locale]);

  return null;
}
