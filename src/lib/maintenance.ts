import { prisma } from './db';
import { STORE_WHATSAPP_NUMBER } from './contact';

export const MAINTENANCE_SETTING_KEY = 'maintenance_mode';
export const MAINTENANCE_MESSAGE_AR = 'المتجر تحت الصيانة حالياً. نعتذر عن الإزعاج، يرجى المحاولة بعد قليل.';

// The proxy asks on every storefront request, so the answer is cached briefly.
const CACHE_TTL_MS = 10_000;
let cache = { enabled: false, readAt: 0 };

/** Customer pages that open without signing in. Admin, supplier and courier pages stay available. */
export function isStorefrontPath(pathname: string) {
  return /^\/(?:ar|en)(?:\/|$)/.test(pathname) || pathname.startsWith('/invoice/view/');
}

export async function isMaintenanceEnabled({ fresh = false } = {}) {
  if (!fresh && Date.now() - cache.readAt < CACHE_TTL_MS) return cache.enabled;
  try {
    const setting = await prisma.siteSettings.findUnique({ where: { key: MAINTENANCE_SETTING_KEY } });
    cache = { enabled: setting?.value === 'true', readAt: Date.now() };
  } catch (error) {
    // Keep the last known state: a database hiccup must not open or close the store.
    console.error('[Maintenance] Unable to read the setting:', error);
    cache = { enabled: cache.enabled, readAt: Date.now() };
  }
  return cache.enabled;
}

export async function getStoreWhatsAppNumber() {
  try {
    const setting = await prisma.siteSettings.findUnique({ where: { key: 'whatsapp_number' } });
    const number = setting ? JSON.parse(setting.value)?.number : '';
    if (typeof number === 'string' && number) return number;
  } catch {
    // Fall back to the built-in number.
  }
  return STORE_WHATSAPP_NUMBER;
}

const COPY = {
  ar: {
    dir: 'rtl',
    title: 'نعود إليكم قريباً | رَواق',
    heading: 'نعتذر منكم، رَواق قيد التجديد',
    body: 'نعمل الآن على تحسين المتجر لتكون زيارتكم القادمة أجمل. لن يطول غيابنا بإذن الله.',
    thanks: 'شكراً لصبركم وثقتكم',
    contact: 'تواصلوا معنا عبر واتساب',
    retry: 'إعادة المحاولة',
  },
  en: {
    dir: 'ltr',
    title: 'Back soon | RAWAQ',
    heading: 'Sorry, we are refreshing RAWAQ',
    body: 'We are improving the store so your next visit is even better. We will not be away for long.',
    thanks: 'Thank you for your patience and trust',
    contact: 'Message us on WhatsApp',
    retry: 'Try again',
  },
} as const;

/** Self-contained document, so it renders even while the application itself is being worked on. */
// Inline copy of public/brand/buqja-mark-burgundy.svg: this page is a plain HTML string.
const BUQJA_MARK = '<svg class="logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" role="img" aria-label="بُقجة"><path fill="#8A1C2B" d="M76 46C62 38 50 28 44 12C60 14 72 26 80 40ZM84 46C98 38 110 28 116 12C100 14 88 26 80 40Z"/><circle cx="80" cy="46" r="10" fill="#8A1C2B"/><path fill="#8A1C2B" d="M80 52C40 52 20 82 22 110C24 138 50 150 80 150C110 150 136 138 138 110C140 82 120 52 80 52Z"/><path fill="none" stroke="#F3EADB" stroke-opacity="0.45" stroke-width="2" stroke-linecap="round" d="M74 58Q52 74 42 96M86 58Q108 74 118 96"/><path fill="none" stroke="#E0A43A" stroke-width="1.8" stroke-linecap="round" d="M78.2 88.2l3.6 3.6M81.8 88.2l-3.6 3.6M72.2 94.2l3.6 3.6M75.8 94.2l-3.6 3.6M84.2 94.2l3.6 3.6M87.8 94.2l-3.6 3.6M66.2 100.2l3.6 3.6M69.8 100.2l-3.6 3.6M90.2 100.2l3.6 3.6M93.8 100.2l-3.6 3.6M60.2 106.2l3.6 3.6M63.8 106.2l-3.6 3.6M96.2 106.2l3.6 3.6M99.8 106.2l-3.6 3.6M66.2 112.2l3.6 3.6M69.8 112.2l-3.6 3.6M90.2 112.2l3.6 3.6M93.8 112.2l-3.6 3.6M72.2 118.2l3.6 3.6M75.8 118.2l-3.6 3.6M84.2 118.2l3.6 3.6M87.8 118.2l-3.6 3.6M78.2 124.2l3.6 3.6M81.8 124.2l-3.6 3.6M78.2 100.2l3.6 3.6M81.8 100.2l-3.6 3.6M72.2 106.2l3.6 3.6M75.8 106.2l-3.6 3.6M78.2 106.2l3.6 3.6M81.8 106.2l-3.6 3.6M84.2 106.2l3.6 3.6M87.8 106.2l-3.6 3.6M78.2 112.2l3.6 3.6M81.8 112.2l-3.6 3.6"/></svg>';

export function renderMaintenancePage(locale: 'ar' | 'en', whatsappNumber: string) {
  const t = COPY[locale];
  const number = whatsappNumber.replace(/\D/g, '');
  return `<!DOCTYPE html>
<html lang="${locale}" dir="${t.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${t.title}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px 16px;color:#2B1D17;background:radial-gradient(circle at 50% 0%,#fff 0%,#F3EADB 55%,#E3D3B0 100%);font-family:'Noto Naskh Arabic','Geeza Pro','Segoe UI',system-ui,sans-serif;text-align:center}
main{width:100%;max-width:520px;background:#fff;border:1px solid #E3D3B9;border-radius:260px 260px 28px 28px;padding:10px;box-shadow:0 30px 70px -30px rgba(138,28,43,.35);animation:rise .8s ease-out both}
.arch{border:1px solid #E0A43A;border-radius:250px 250px 20px 20px;padding:56px 28px 36px}
.logo{width:112px;height:112px;display:block;margin:0 auto}
.wordmark{font-family:'Aref Ruqaa','Noto Naskh Arabic',serif;font-size:2.2rem;font-weight:700;color:#8A1C2B;margin-bottom:8px}
.rule{width:96px;margin:18px auto;display:flex;align-items:center;gap:10px}
.rule::before,.rule::after{content:"";flex:1;height:1px;background:#E0A43A}
.rule i{width:7px;height:7px;background:#E0A43A;transform:rotate(45deg)}
h1{font-size:clamp(1.35rem,5.5vw,1.75rem);line-height:1.6}
p{margin-top:12px;line-height:1.9;color:#6B5A50}
.thanks{color:#8A1C2B;font-weight:700}
nav{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:26px}
a{display:inline-block;padding:12px 22px;border-radius:9999px;font-weight:700;font-size:.95rem;text-decoration:none;border:1px solid #8A1C2B;color:#8A1C2B}
a.primary{background:#8A1C2B;color:#FAF5EC}
a:focus-visible{outline:3px solid #E0A43A;outline-offset:2px}
@keyframes rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){main{animation:none}}
</style>
</head>
<body>
<main>
<div class="arch">
${BUQJA_MARK}
<div class="wordmark">بُقجة</div>
<h1>${t.heading}</h1>
<div class="rule" aria-hidden="true"><i></i></div>
<p>${t.body}</p>
<p class="thanks">${t.thanks}</p>
<nav>
<a class="primary" href="https://wa.me/${number}" rel="noreferrer">${t.contact}</a>
<a href="">${t.retry}</a>
</nav>
</div>
</main>
</body>
</html>`;
}
