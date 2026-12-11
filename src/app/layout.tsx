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

const DESCRIPTION = 'بُقجة متجر أونلاين للميكب والعطور ومستلزمات البنت في الأردن. توصيل لكل المحافظات، والدفع عند الاستلام، وكل طلب بيوصلك ملفوف ببقجة.';

export const metadata: Metadata = {
  ...(BASE_URL ? { metadataBase: new URL(BASE_URL) } : {}),
  title: {
    default: 'بُقجة | كل زينتك بصُرّة وحدة',
    template: '%s | بُقجة',
  },
  description: DESCRIPTION,
  // Icons and the share image come from the files next to this layout
  // (icon.svg, icon1.png, apple-icon.png, opengraph-image.png).
  keywords: ['بُقجة', 'Buqja', 'ميكب', 'عطور', 'مستحضرات تجميل الأردن', 'عمّان'],
  authors: [{ name: 'بُقجة', ...(BASE_URL ? { url: BASE_URL } : {}) }],
  creator: 'Buqja', publisher: 'Buqja',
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
    siteName: 'بُقجة | Buqja', title: 'بُقجة | كل زينتك بصُرّة وحدة',
    description: DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'بُقجة | كل زينتك بصُرّة وحدة', description: DESCRIPTION,
  },
  ...(BASE_URL ? { alternates: { canonical: BASE_URL, languages: { ar: `${BASE_URL}/ar`, en: `${BASE_URL}/en` } } } : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning className={`${arefRuqaa.variable} ${tajawal.variable} ${marcellus.variable}`} style={{ colorScheme: 'light' }}>
      <body className="antialiased min-h-screen flex flex-col">
        <ActiveOrderBanner />
        {children}
      </body>
    </html>
  );
}
