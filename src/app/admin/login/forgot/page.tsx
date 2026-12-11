'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { confirmPasswordReset, requestPasswordReset } from '@/actions/password-reset';

const FIELD = 'block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-brand';
const BUTTON = 'w-full rounded-md bg-brand px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50';
const LABEL = 'mb-1 block text-sm font-bold text-zinc-700';

export default function ForgotPasswordPage() {
  const [request, requestAction, isSending] = useActionState(requestPasswordReset, null);
  const [reset, resetAction, isSaving] = useActionState(confirmPasswordReset, null);
  const sentTo = request && 'sent' in request ? request.email : null;
  const done = Boolean(reset && 'done' in reset);
  const error = reset && 'error' in reset ? reset.error : request && 'error' in request ? request.error : null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-linen px-4 py-8" dir="rtl">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-line bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <img src="/brand/buqja-mark-burgundy.svg" alt="بُقجة" className="mb-3 h-20 w-20 object-contain" />
          <h1 className="text-2xl font-bold text-brand">نسيت كلمة المرور</h1>
          <p className="mt-2 text-sm text-zinc-600">
            {done ? 'تم تغيير كلمة المرور بنجاح.' : sentTo ? 'أدخل الرمز وكلمة المرور الجديدة.' : 'أدخل بريدك الوظيفي وسنرسل لك رمز تحقق.'}
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-center text-sm font-bold text-red-600">{error}</p>
        )}

        {done ? (
          <Link href="/admin/login" className={`${BUTTON} block text-center`}>تسجيل الدخول</Link>
        ) : sentTo ? (
          <form action={resetAction} className="space-y-4">
            <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-center text-sm text-emerald-800">
              إذا كان هذا البريد مسجلاً لدينا فسيصلك رمز من 6 أرقام خلال دقيقة. تفقّد البريد غير المرغوب فيه أيضاً.
            </p>
            <input type="hidden" name="email" value={sentTo} />
            <div>
              <label htmlFor="code" className={LABEL}>رمز التحقق</label>
              <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required dir="ltr" className={`${FIELD} text-center text-lg tracking-[0.5em]`} />
            </div>
            <div>
              <label htmlFor="password" className={LABEL}>كلمة المرور الجديدة (8 أحرف على الأقل)</label>
              <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required dir="ltr" className={FIELD} />
            </div>
            <div>
              <label htmlFor="confirm" className={LABEL}>تأكيد كلمة المرور</label>
              <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} maxLength={128} required dir="ltr" className={FIELD} />
            </div>
            <button type="submit" disabled={isSaving} className={BUTTON}>{isSaving ? 'جاري الحفظ...' : 'تغيير كلمة المرور'}</button>
          </form>
        ) : (
          <form action={requestAction} className="space-y-4">
            <div>
              <label htmlFor="email" className={LABEL}>البريد الإلكتروني</label>
              <input id="email" name="email" type="email" autoComplete="email" required dir="ltr" className={FIELD} />
            </div>
            <button type="submit" disabled={isSending} className={BUTTON}>{isSending ? 'جاري الإرسال...' : 'أرسل الرمز'}</button>
          </form>
        )}

        {!done && (
          <p className="text-center text-sm">
            <Link href="/admin/login" className="font-bold text-brand hover:underline">العودة لتسجيل الدخول</Link>
          </p>
        )}
      </div>
    </div>
  );
}
