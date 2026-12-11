import { getCMSContent } from '@/lib/cms';

interface AnnouncementBarProps {
  locale?: string;
}

export async function AnnouncementBar({ locale = 'ar' }: AnnouncementBarProps) {
  const isAr = locale === 'ar';

  const data = await getCMSContent('announcement_bar', {
    enabled: true,
    textAr: 'توصيل لكل محافظات الأردن، والدفع عند الاستلام',
    textEn: 'Delivery to every governorate in Jordan, cash on delivery',
    linkAr: '',
    linkEn: '',
  });

  if (!data.enabled) return null;

  const textValue = isAr ? data.textAr : data.textEn;
  const linkValue = isAr ? data.linkAr : data.linkEn;
  const text = typeof textValue === 'string' ? textValue.trim() : '';
  const link = typeof linkValue === 'string' ? linkValue.trim() : '';
  const safeLink = (link.startsWith('/') && !link.startsWith('//')) || /^https?:\/\//i.test(link) ? link : '';

  if (!text) return null;

  return (
    <div
      className="w-full bg-brand px-4 py-2.5 text-center sm:py-3"
      dir={isAr ? 'rtl' : 'ltr'}
      role="region"
      aria-label={isAr ? 'إعلان بُقجة' : 'Buqja announcement'}
    >
      {safeLink ? (
        <a
          href={safeLink}
          className="mx-auto block max-w-7xl break-words text-xs font-medium leading-relaxed tracking-wide text-linen transition-colors duration-200 hover:text-linen sm:text-sm"
        >
          {text}
        </a>
      ) : (
        <p className="m-0 mx-auto block max-w-7xl break-words text-xs font-medium leading-relaxed tracking-wide text-linen sm:text-sm">
          {text}
        </p>
      )}
    </div>
  );
}
