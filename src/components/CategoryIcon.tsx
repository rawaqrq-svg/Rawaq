import type { CategoryKind } from '@/lib/category-cards';

/* One drawing style for all categories: burgundy outline, saffron details, same stroke width. */
const ICONS: Record<CategoryKind, React.ReactNode> = {
  makeup: (
    <>
      <path className="fill-accent" d="M19 27V15l10-7v19z" />
      <rect x="17" y="27" width="14" height="9" rx="1" />
      <rect x="15" y="36" width="18" height="20" rx="2" />
      <path d="M46 8c4 5 5 11 2 16h-4c-3-5-2-11 2-16z" className="fill-accent" />
      <path d="M43 24h6v8h-6zM44 32h4v24h-4z" />
    </>
  ),
  perfume: (
    <>
      <rect x="15" y="26" width="34" height="30" rx="9" />
      <circle cx="32" cy="41" r="7" className="fill-accent" />
      <path d="M27 26v-7h10v7" />
      <rect x="24" y="9" width="16" height="10" rx="3" className="fill-accent" />
    </>
  ),
  skin: (
    <>
      <rect x="12" y="34" width="40" height="22" rx="7" />
      <path className="fill-accent" d="M12 42h40v7H12z" />
      <rect x="15" y="26" width="34" height="8" rx="3" />
      <path d="M32 8c5 6 7 9 7 12a7 7 0 0 1-14 0c0-3 2-6 7-12z" className="fill-accent" />
    </>
  ),
  body: (
    <>
      <rect x="18" y="24" width="28" height="32" rx="8" />
      <rect x="18" y="35" width="28" height="11" className="fill-accent" />
      <path d="M27 24v-6h10v6M32 18v-8M32 10h11v5" />
    </>
  ),
  hair: (
    <>
      <path d="M22 18h20l-3 38H25z" />
      <path className="fill-accent" d="M23.5 32h17l-1 12h-15z" />
      <rect x="25" y="8" width="14" height="10" rx="2" />
      <path d="M50 22c5 6-3 10 2 16s-1 10 1 14" />
    </>
  ),
  gift: (
    <>
      <rect x="13" y="30" width="38" height="26" rx="3" />
      <rect x="10" y="21" width="44" height="9" rx="2" />
      <path className="fill-accent" d="M28 21h8v35h-8z" />
      <path className="fill-accent" d="M32 21c-9 0-14-3-12-8 2-4 9-2 12 8zm0 0c9 0 14-3 12-8-2-4-9-2-12 8z" />
    </>
  ),
  other: (
    <>
      <path d="M32 24c-14 0-21 9-21 18s8 14 21 14 21-5 21-14-7-18-21-18z" />
      <path className="fill-accent" d="M32 24c-6-3-10-8-12-15 7 1 11 6 12 12 1-6 5-11 12-12-2 7-6 12-12 15z" />
      <path className="fill-accent" d="M32 34l6 6-6 6-6-6z" />
    </>
  ),
};

export function CategoryIcon({ kind, className = '' }: { kind: CategoryKind; className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`text-brand ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[kind]}
    </svg>
  );
}
