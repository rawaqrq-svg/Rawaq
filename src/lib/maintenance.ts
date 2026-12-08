import { createHash } from 'crypto';
import { prisma } from './db';
import { STORE_WHATSAPP_NUMBER } from './contact';

export const MAINTENANCE_SETTING_KEY = 'maintenance_mode';
export const MAINTENANCE_MESSAGE_AR = 'المتجر تحت الصيانة حالياً. نعتذر عن الإزعاج، يرجى المحاولة بعد قليل.';

// The proxy asks on every storefront request, so the answer is cached briefly.
const CACHE_TTL_MS = 10_000;
let cache = { enabled: false, readAt: 0 };

/** Customer pages that open without signing in. Staff, supplier and courier pages stay available. */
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

// Read-only twin of validateSessionToken (lib/auth.ts): browsing the storefront must
// not extend or delete an admin session.
async function isSignedInStaff(token: string) {
  try {
    const session = await prisma.session.findUnique({
      where: { id: createHash('sha256').update(token).digest('hex') },
      include: { employee: { include: { role: true } } },
    });
    if (!session?.employee.isActive) return false;
    const now = Date.now();
    const isCashier = session.employee.role.name === 'Cashier';
    if (now >= session.expiresAt.getTime()) return false;
    if (now - session.createdAt.getTime() >= (isCashier ? 15 : 12) * 60 * 60 * 1000) return false;
    return isCashier || now - session.lastActivityAt.getTime() < 30 * 60 * 1000;
  } catch {
    return false;
  }
}

/** True when this visitor must not use the store. Signed-in staff are let through. */
export async function isStoreClosedFor(sessionToken: string | undefined, options?: { fresh?: boolean }) {
  if (!(await isMaintenanceEnabled(options))) return false;
  return !sessionToken || !(await isSignedInStaff(sessionToken));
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
    heading: 'نعتذر منكم، الرَّواق قيد التجديد',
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
body{min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px 16px;color:#3F4832;background:radial-gradient(circle at 50% 0%,#fff 0%,#F7F3EA 55%,#EDE3D0 100%);font-family:'Noto Naskh Arabic','Geeza Pro','Segoe UI',system-ui,sans-serif;text-align:center}
main{width:100%;max-width:520px;background:#fff;border:1px solid #D9C6A8;border-radius:260px 260px 28px 28px;padding:10px;box-shadow:0 30px 70px -30px rgba(63,72,50,.35);animation:rise .8s ease-out both}
.arch{border:1px solid #B7935F;border-radius:250px 250px 20px 20px;padding:56px 28px 36px}
img{width:128px;height:128px;object-fit:contain;display:block;margin:0 auto 12px}
.rule{width:96px;margin:18px auto;display:flex;align-items:center;gap:10px}
.rule::before,.rule::after{content:"";flex:1;height:1px;background:#B7935F}
.rule i{width:7px;height:7px;background:#B7935F;transform:rotate(45deg)}
h1{font-size:clamp(1.35rem,5.5vw,1.75rem);line-height:1.6}
p{margin-top:12px;line-height:1.9;color:#5d6450}
.thanks{color:#8a6a3b;font-weight:700}
nav{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:26px}
a{display:inline-block;padding:12px 22px;border-radius:9999px;font-weight:700;font-size:.95rem;text-decoration:none;border:1px solid #3F4832;color:#3F4832}
a.primary{background:#3F4832;color:#fff}
a:focus-visible{outline:3px solid #B7935F;outline-offset:2px}
@keyframes rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){main{animation:none}}
</style>
</head>
<body>
<main>
<div class="arch">
<img src="/brand/logo_rawaq.png" alt="${locale === 'ar' ? 'رَواق' : 'RAWAQ'}">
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
