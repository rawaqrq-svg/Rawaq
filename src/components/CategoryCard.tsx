import { StoreImage } from '@/components/StoreImage';
import Link from 'next/link';
import { CategoryIcon } from '@/components/CategoryIcon';
import { formatProductCount, type CategoryKind } from '@/lib/category-cards';

const TINTS: Record<CategoryKind, string> = {
  makeup: 'bg-blush',
  perfume: 'bg-linen',
  skin: 'bg-sage',
  body: 'bg-sage',
  hair: 'bg-sage',
  gift: 'bg-apricot',
  other: 'bg-linen',
};

export function CategoryCard({
  href,
  name,
  kind,
  productCount,
  photoUrl,
  isAr,
}: {
  href: string;
  name: string;
  kind: CategoryKind;
  productCount: number;
  photoUrl?: string;
  isAr: boolean;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-[20px] border border-line bg-surface transition duration-300 hover:-translate-y-1 hover:border-brand"
    >
      <div className={`relative aspect-[4/3] w-full ${TINTS[kind]}`}>
        {photoUrl ? (
          <StoreImage
            src={photoUrl}
            alt=""
            fill
            sizes="(max-width: 768px) 50vw, 340px"
            // multiply lets a studio photo's white backdrop take the card tint
            className="object-contain p-3 mix-blend-multiply"
          />
        ) : (
          <CategoryIcon kind={kind} className="absolute inset-0 m-auto h-3/5 w-3/5" />
        )}
      </div>
      <div className="flex flex-1 flex-col items-center justify-center bg-surface px-3 py-4 text-center">
        <h3 className="font-heading text-lg font-bold leading-snug text-ink sm:text-xl">{name}</h3>
        <p className="mt-1 font-body text-sm font-medium text-ink-muted">{formatProductCount(productCount, isAr)}</p>
      </div>
    </Link>
  );
}
