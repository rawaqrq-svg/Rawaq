'use server';

import { headers } from 'next/headers';
import { after } from 'next/server';
import { z } from 'zod';
import { checkRateLimit } from '@/lib/rate-limit';
import { issueResetCode, resetPasswordWithCode } from '@/lib/password-reset';

const TOO_MANY = 'محاولات كثيرة. انتظر قليلاً ثم حاول مرة أخرى.';
const emailSchema = z.string().trim().toLowerCase().email().max(254);

async function clientIp() {
  return (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
}

export async function requestPasswordReset(_prev: unknown, formData: FormData) {
  const email = emailSchema.safeParse(formData.get('email'));
  if (!email.success) return { error: 'يرجى إدخال بريد إلكتروني صحيح' };

  if (!(await checkRateLimit(await clientIp(), 'password_reset_request_ip', 10, 15))) {
    return { error: TOO_MANY };
  }

  // Per-address limits apply whether or not the account exists, and stay silent.
  const allowed =
    (await checkRateLimit(email.data, 'password_reset_request', 3, 15)) &&
    (await checkRateLimit(email.data, 'password_reset_daily', 10, 24 * 60));

  // Send after responding, so the response time does not reveal whether the account exists.
  if (allowed) {
    after(() => issueResetCode(email.data).catch((error) => console.error('[Password Reset] request failed:', error)));
  }

  return { sent: true, email: email.data };
}

export async function confirmPasswordReset(_prev: unknown, formData: FormData) {
  const parsed = z
    .object({
      email: emailSchema,
      code: z.string().trim().regex(/^\d{6}$/, 'الرمز مكوّن من 6 أرقام'),
      password: z.string().min(1, 'أدخل كلمة المرور الجديدة').max(128),
      confirm: z.string(),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (parsed.data.password !== parsed.data.confirm) return { error: 'كلمتا المرور غير متطابقتين' };

  const ipAddress = await clientIp();
  if (!(await checkRateLimit(ipAddress, 'password_reset_confirm', 10, 15))) return { error: TOO_MANY };

  const result = await resetPasswordWithCode({ ...parsed.data, ipAddress });
  return result.success ? { done: true } : { error: result.error };
}
