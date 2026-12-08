'use client';

import { useState, useTransition } from 'react';
import { setMaintenanceMode } from '@/actions/maintenance';

export function MaintenanceToggle({ enabled, canManage }: { enabled: boolean; canManage: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');

  const toggle = () => {
    const next = !enabled;
    if (next && !window.confirm('سيتم إغلاق المتجر أمام الزبائن ولن يتمكنوا من إرسال الطلبات. هل تريد تفعيل وضع الصيانة؟')) return;
    setError('');
    startTransition(async () => {
      try {
        await setMaintenanceMode(next);
      } catch {
        setError('تعذر تغيير وضع الصيانة. حدّث الصفحة ثم أعد المحاولة.');
      }
    });
  };

  return (
    <section className={`rounded-lg border p-5 ${enabled ? 'border-amber-300 bg-amber-50' : 'bg-white'}`}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-bold">وضع الصيانة</h2>
          <p className="mt-1 text-sm text-zinc-600">
            {enabled
              ? 'مُفعّل: يرى الزبائن رسالة الاعتذار ولا يمكنهم الطلب.'
              : 'متوقف: المتجر يعمل بشكل طبيعي.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold">{pending ? 'جارٍ الحفظ…' : enabled ? 'مُفعّل' : 'متوقف'}</span>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="تفعيل وضع الصيانة"
            onClick={toggle}
            disabled={pending || !canManage}
            dir="ltr"
            className={`relative h-8 w-14 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7935F] focus-visible:ring-offset-2 disabled:opacity-50 ${enabled ? 'bg-amber-600' : 'bg-zinc-300'}`}
          >
            <span className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-6' : ''}`} />
          </button>
        </div>
      </div>
      <p className="mt-3 text-xs text-zinc-500">
        تظهر الرسالة لكل من يفتح المتجر، بمن فيهم الموظفون. صفحات الإدارة والموردين والتوصيل لا تتأثر. قد يستغرق التغيير حتى 10 ثوانٍ.{' '}
        <a href="/ar?maintenance_preview=1" target="_blank" rel="noreferrer" className="font-bold text-[#3F4832] underline">معاينة رسالة الاعتذار</a>
      </p>
      {!canManage && <p className="mt-2 text-xs text-zinc-500">تغيير هذا الإعداد متاح للأدمن الرئيسي فقط.</p>}
      {error && <p role="alert" className="mt-2 text-sm font-bold text-red-700">{error}</p>}
    </section>
  );
}
