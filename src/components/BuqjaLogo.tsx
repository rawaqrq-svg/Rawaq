import React from 'react';

/**
 * Buqja logo: the bundle mark (from public/brand/buqja-mark-*.svg) plus the name.
 * variant picks colours for the surface behind it.
 */
const VARIANTS = {
  onLight: { body: '#8A1C2B', fold: '#F3EADB', stitch: '#E0A43A', name: '#8A1C2B' },
  onBrand: { body: '#F3EADB', fold: '#8A1C2B', stitch: '#E0A43A', name: '#F3EADB' },
  onDark: { body: '#E0A43A', fold: '#2B1D17', stitch: '#8A1C2B', name: '#F3EADB' },
} as const;

export type BuqjaLogoVariant = keyof typeof VARIANTS;

const KNOT = 'M76 46C62 38 50 28 44 12C60 14 72 26 80 40ZM84 46C98 38 110 28 116 12C100 14 88 26 80 40Z';
const BODY = 'M80 52C40 52 20 82 22 110C24 138 50 150 80 150C110 150 136 138 138 110C140 82 120 52 80 52Z';
const FOLDS = 'M74 58Q52 74 42 96M86 58Q108 74 118 96';
const STITCHES = 'M78.2 88.2l3.6 3.6M81.8 88.2l-3.6 3.6M72.2 94.2l3.6 3.6M75.8 94.2l-3.6 3.6M84.2 94.2l3.6 3.6M87.8 94.2l-3.6 3.6M66.2 100.2l3.6 3.6M69.8 100.2l-3.6 3.6M90.2 100.2l3.6 3.6M93.8 100.2l-3.6 3.6M60.2 106.2l3.6 3.6M63.8 106.2l-3.6 3.6M96.2 106.2l3.6 3.6M99.8 106.2l-3.6 3.6M66.2 112.2l3.6 3.6M69.8 112.2l-3.6 3.6M90.2 112.2l3.6 3.6M93.8 112.2l-3.6 3.6M72.2 118.2l3.6 3.6M75.8 118.2l-3.6 3.6M84.2 118.2l3.6 3.6M87.8 118.2l-3.6 3.6M78.2 124.2l3.6 3.6M81.8 124.2l-3.6 3.6M78.2 100.2l3.6 3.6M81.8 100.2l-3.6 3.6M72.2 106.2l3.6 3.6M75.8 106.2l-3.6 3.6M78.2 106.2l3.6 3.6M81.8 106.2l-3.6 3.6M84.2 106.2l3.6 3.6M87.8 106.2l-3.6 3.6M78.2 112.2l3.6 3.6M81.8 112.2l-3.6 3.6';

export function BuqjaMark({ variant = 'onLight', className }: { variant?: BuqjaLogoVariant; className?: string }) {
  const c = VARIANTS[variant];
  return (
    <svg viewBox="0 0 160 160" className={className} aria-hidden="true" focusable="false">
      <path fill={c.body} d={KNOT} />
      <circle cx="80" cy="46" r="10" fill={c.body} />
      <path fill={c.body} d={BODY} />
      <path fill="none" stroke={c.fold} strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" d={FOLDS} />
      <path fill="none" stroke={c.stitch} strokeWidth="1.8" strokeLinecap="round" d={STITCHES} />
    </svg>
  );
}

interface BuqjaLogoProps {
  variant?: BuqjaLogoVariant;
  layout?: 'horizontal' | 'stacked';
  showLatin?: boolean;
  /** sm: compact header · md: header · lg: footer / hero */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES = {
  sm: { mark: 'h-8 w-8', name: 'text-xl', latin: 'text-[8px]' },
  md: { mark: 'h-11 w-11', name: 'text-2xl sm:text-3xl', latin: 'text-[9px]' },
  lg: { mark: 'h-20 w-20', name: 'text-4xl', latin: 'text-xs' },
} as const;

export function BuqjaLogo({ variant = 'onLight', layout = 'horizontal', showLatin = false, size = 'md', className = '' }: BuqjaLogoProps) {
  const s = SIZES[size];
  const stacked = layout === 'stacked';
  return (
    <span
      role="img"
      aria-label="بُقجة"
      className={`inline-flex items-center ${stacked ? 'flex-col gap-2' : 'gap-2'} ${className}`}
    >
      <BuqjaMark variant={variant} className={`${s.mark} shrink-0 transition-all duration-300`} />
      <span className={`flex flex-col ${stacked ? 'items-center' : 'items-start'}`} style={{ color: VARIANTS[variant].name }}>
        <span className={`font-heading font-bold leading-[1.3] ${s.name}`}>بُقجة</span>
        {showLatin && (
          <span dir="ltr" className={`font-english leading-none tracking-[0.5em] -me-[0.5em] ${s.latin}`}>BUQJA</span>
        )}
      </span>
    </span>
  );
}
