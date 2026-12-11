import type { Metadata, Viewport } from "next";
import { Aref_Ruqaa, Tajawal, Marcellus } from "next/font/google";
import { ActiveOrderBanner } from "@/components/ActiveOrderBanner";
import "./globals.css";

// Self-hosted by next/font so they satisfy the CSP `font-src 'self'` rule.
const arefRuqaa = Aref_Ruqaa({ subsets: ['arabic'], weight: ['400', '700'], display: 'swap', variable: '--font-ruqaa' });
const tajawal = Tajawal({ subsets: ['arabic'], weight: ['400', '500', '700'], display: 'swap', variable: '--font-tajawal' });
const marcellus = Marcellus({ subsets: ['latin'], weight: '400', display: 'swap', variable: '--font-marcellus' });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#8A1C2B',
};

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') || process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://www.rawaq-jo.online';

export const metadata: Metadata = {
  ...(BASE_URL ? { metadataBase: new URL(BASE_URL) } : {}),
  title: {
    default: 'رَواق | أناقة من روح الأصالة',
    template: '%s | رَواق',
  },
  description:
    'رَواق — كوزمتكس وعبايات وأثواب أردنية وفساتين بروح أردنية معاصرة.',
  icons: {
    icon: [
      { url: '/brand/logo_rawaq.png', type: 'image/png' },
    ],
    apple: [
      { url: '/brand/logo_rawaq.png', type: 'image/png' },
    ],
  },
  keywords: [
    'رَواق', 'RAWAQ', 'عبايات', 'أثواب أردنية', 'فساتين',
    'مكياج',
    'مستحضرات تجميل',
    'عناية بالبشرة',
    'ارواج',
    'كريم اساس',
    'Makeup',
    'Cosmetics',
    'Skincare'
  ],
  authors: [{ name: 'رَواق', ...(BASE_URL ? { url: BASE_URL } : {}) }],
  creator: 'RAWAQ', publisher: 'RAWAQ',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'ar_JO',
    alternateLocale: ['en_US'],
    ...(BASE_URL ? { url: BASE_URL } : {}),
    siteName: 'رَواق | RAWAQ', title: 'رَواق | أناقة من روح الأصالة',
    description:
      'اكتشفي رَواق: أناقة من روح الأصالة الأردنية.',
    ...(BASE_URL ? { images: [{ url: `${BASE_URL}/brand/logo_rawaq.png`, alt: 'رَواق — RAWAQ' }] } : {}),
  },
  twitter: {
    card: 'summary_large_image',
    title: 'رَواق | RAWAQ', description: 'أناقة من روح الأصالة الأردنية',
    ...(BASE_URL ? { images: [`${BASE_URL}/brand/logo_rawaq.png`] } : {}),
  },
  ...(BASE_URL ? { alternates: { canonical: BASE_URL, languages: { ar: `${BASE_URL}/ar`, en: `${BASE_URL}/en` } } } : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={`${arefRuqaa.variable} ${tajawal.variable} ${marcellus.variable}`} style={{ colorScheme: 'light' }}>
      <body className="antialiased min-h-screen flex flex-col">
        <ActiveOrderBanner />
        {children}
      </body>
    </html>
  );
}
