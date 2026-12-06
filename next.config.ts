import type { NextConfig } from "next";

const securityHeaders = [
  // منع تضمين الموقع داخل iframe (حماية من Clickjacking)
  { key: 'X-Frame-Options', value: 'DENY' },
  // منع تخمين نوع المحتوى (MIME sniffing)
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // إخفاء الـ Referer من الروابط الخارجية
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // تقييد صلاحيات المتصفح
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=()' },
  // إجبار HTTPS (HSTS) - 1 سنة
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
];


// Content-Security-Policy. Shipped in REPORT-ONLY mode first: violations show up in the
// browser console without blocking anything. Once the console is clean on the real
// site, switch the header key below to 'Content-Security-Policy' to enforce it.
// ('unsafe-inline' is required until nonce-based CSP is adopted for Next.js inline scripts.)
export const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://*.supabase.com https://placehold.co https://api.qrserver.com",
  "media-src 'self' blob: https://*.supabase.co https://*.supabase.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "frame-src https://maps.google.com https://www.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const nextConfig: NextConfig = {
  // السماح بالتطوير من الجهاز الآخر على الشبكة المحلية
  allowedDevOrigins: ['192.168.100.15'],

  // إخفاء هوية الـ framework
  poweredByHeader: false,
  // ضغط الاستجابات
  compress: true,
  // تحسين React في production
  reactStrictMode: true,

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
      },
      // Supabase Storage
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.com',
      },
    ],
    // تحسين جودة الصور
    formats: ['image/avif', 'image/webp'],
    // Cache الصور لمدة أسبوع
    minimumCacheTTL: 604800,
  },

  experimental: {
    agentUpgrade: 'security',
    authInterrupts: true,
    serverActions: {
      // تقليل الحد الأقصى لرفع الملفات (50mb كبير جداً)
      bodySizeLimit: '10mb',
    },
  },

  async headers() {
    return [
      {
        // تطبيق Security Headers على كل الصفحات العامة
        source: '/((?!admin|pos|api).*)',
        headers: [
          ...securityHeaders,
          { key: 'Content-Security-Policy-Report-Only', value: contentSecurityPolicy },
        ],
      },
      {
        // تطبيق Security Headers على الصفحات الإدارية أيضاً
        source: '/(admin|pos)(.*)',
        headers: [
          ...securityHeaders,
          { key: 'Content-Security-Policy-Report-Only', value: contentSecurityPolicy },
          // منع فهرسة الصفحات الإدارية
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        ],
      },
    ];
  },

  async redirects() {
    return [
      {
        source: '/',
        destination: '/ar',
        permanent: true,
      },
      {
        source: '/r/products/:slug*',
        destination: '/ar/products/:slug*',
        permanent: false,
      },
      {
        source: '/r/products',
        destination: '/ar/shop',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
