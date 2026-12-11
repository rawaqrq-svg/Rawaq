import type { ReactNode } from 'react';

type RawaqProductFrameProps = {
  children: ReactNode;
  className?: string;
  variant?: 'card' | 'gallery';
  showBottomAccent?: boolean;
};

/**
 * A decorative shell for storefront product media. It deliberately contains
 * no image or product logic, so any current or future product image inherits
 * the same Rawaq visual treatment without modifying the image file.
 */
export function RawaqProductFrame({
  children,
  className = '',
  variant = 'card',
}: RawaqProductFrameProps) {
  return (
    <div className={`relative overflow-hidden ${variant === 'gallery' ? 'aspect-square' : 'aspect-[4/5]'} rounded-[1.5rem] rounded-tr-[2.5rem] rounded-bl-[2.5rem] border-[4px] border-line ring-1 ring-line bg-linen shadow-sm transition-all duration-300 hover:shadow-md hover:ring-accent/50 ${className}`}>
      {children}
    </div>
  );
}
