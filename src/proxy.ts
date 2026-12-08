import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { updateSession } from './utils/supabase/middleware';
import { getStoreWhatsAppNumber, isStorefrontPath, isStoreClosedFor, renderMaintenancePage } from './lib/maintenance';

const SESSION_COOKIE_NAME = 'makeup_session';

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Public pages do not use Supabase Auth. Avoid a remote getUser() request on
  // every storefront navigation; retain session refresh on admin routes.
  const supabaseResponse = pathname.startsWith('/admin')
    ? await updateSession(request)
    : NextResponse.next({ request });
  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const roleCookie = request.cookies.get('makeup_role')?.value;

  const isAdminRoute = pathname.startsWith('/admin') && !pathname.startsWith('/admin/login');
  const retiredAdminSections = [
    '/admin/security',
    '/admin/brands',
    '/admin/ingredients',
    '/admin/shades',
    '/admin/product-templates',
    '/admin/warehouses',
    '/admin/purchase-orders',
    '/admin/sales',
    '/admin/roles',
    '/admin/transactions',
    '/admin/financials',
  ];
  if (retiredAdminSections.some((route) => pathname === route || pathname.startsWith(`${route}/`))) {
    return new NextResponse('Not Found', { status: 404 });
  }
  if (/^\/(?:ar\/|en\/)?pos(?:\/|$)/.test(pathname)) return new NextResponse('Not Found', { status: 404 });
  let finalResponse = supabaseResponse;

  function redirectWithCookies(url: URL) {
    const res = NextResponse.redirect(url);
    // Copy cookies set by Supabase
    supabaseResponse.cookies.getAll().forEach(cookie => {
      res.cookies.set(cookie.name, cookie.value);
    });
    return res;
  }

  // 2. Absolute POS Cashier Isolation (P2-002)
  if (isAdminRoute && roleCookie === 'Cashier') {
    // Cashiers are completely isolated to /pos
    return new NextResponse('Forbidden', { status: 403 });
  }

  // Early routing check: if accessing protected routes without a cookie, redirect immediately.
  if (isAdminRoute && !sessionToken) {
    return redirectWithCookies(new URL('/admin/login', request.url));
  }

  // Supplier Portal, Profile & Public Invoice Isolation: منع إضافة بادئة اللغة /ar أو /en وإزالتها إن وُجدت
  if (
    pathname.startsWith('/ar/supplier-portal') ||
    pathname.startsWith('/en/supplier-portal') ||
    pathname.startsWith('/ar/supplier-profile') ||
    pathname.startsWith('/en/supplier-profile') ||
    pathname.startsWith('/ar/invoice/view') ||
    pathname.startsWith('/en/invoice/view') ||
    pathname.startsWith('/ar/verify') ||
    pathname.startsWith('/en/verify')
  ) {
    const cleanPath = pathname.replace(/^\/(?:ar|en)/, '');
    return redirectWithCookies(new URL(cleanPath, request.url));
  }

  // Locale handling logic
  const isPublicRoute =
    !pathname.startsWith('/admin') &&
    !pathname.startsWith('/delivery/') &&
    !pathname.startsWith('/supplier-portal') &&
    !pathname.startsWith('/supplier-profile') &&
    !pathname.startsWith('/invoice/view') &&
    !pathname.startsWith('/verify');
  if (isPublicRoute) {
    if (pathname === '/') {
      return redirectWithCookies(new URL('/ar', request.url));
    }
    
    // If it doesn't start with /ar or /en, redirect to /ar/path
    const localeMatch = pathname.match(/^\/(ar|en)(\/|$)/);
    if (!localeMatch) {
      return redirectWithCookies(new URL(`/ar${pathname}`, request.url));
    }
  }

  if (isStorefrontPath(pathname)) {
    const isPreview = request.nextUrl.searchParams.has('maintenance_preview');
    // Server actions pass through so an open checkout gets a readable error from the action itself.
    const isServerAction = request.method === 'POST' && request.headers.has('next-action');
    if (isPreview || (!isServerAction && await isStoreClosedFor(sessionToken))) {
      const locale = pathname.startsWith('/en') ? 'en' : 'ar';
      return new NextResponse(renderMaintenancePage(locale, await getStoreWhatsAppNumber()), {
        status: isPreview ? 200 : 503,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          ...(!isPreview && { 'Retry-After': '3600' }),
        },
      });
    }
  }

  return finalResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - sitemap.xml (sitemap file)
     * - robots.txt (robots file)
     * - logo.png and any other static files
     */
    '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
