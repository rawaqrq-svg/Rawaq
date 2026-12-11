'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CategoryIcon } from '@/components/CategoryIcon';
import type { CategoryKind } from '@/lib/category-cards';

export type CategoryRailItem = {
  id: string;
  label: string;
  href: string;
  /** 'all' shows the Buqja bundle mark. */
  kind: CategoryKind | 'all';
  selected: boolean;
};

export function CategoryRail({ items, label }: { items: CategoryRailItem[]; label: string }) {
  const railRef = useRef<HTMLUListElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);

  // The header shrinks on scroll, so the sticky offset follows its real height.
  useEffect(() => {
    const header = document.querySelector('header');
    if (!header) return;
    const observer = new ResizeObserver(() => setHeaderHeight(header.offsetHeight));
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  // Keep the selected category visible after navigating, without moving the page.
  const selectedId = items.find((item) => item.selected)?.id;
  useEffect(() => {
    const rail = railRef.current;
    const current = rail?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!rail || !current) return;
    const railBox = rail.getBoundingClientRect();
    const box = current.getBoundingClientRect();
    rail.scrollBy({ left: box.left + box.width / 2 - (railBox.left + railBox.width / 2) });
  }, [selectedId]);

  return (
    <nav
      aria-label={label}
      style={{ top: headerHeight }}
      className="z-30 -mx-4 mb-4 max-md:sticky max-md:border-b max-md:border-line max-md:bg-bg sm:-mx-8 md:mx-0"
    >
      <ul
        ref={railRef}
        // The fade sits on the end edge in both directions; pe-10 lets the last item scroll clear of it.
        className="flex snap-x snap-proximity scroll-ps-4 gap-4 overflow-x-auto py-3 ps-4 pe-10 [mask-image:linear-gradient(to_right,black_calc(100%-2.5rem),transparent)] [scrollbar-width:none] rtl:[mask-image:linear-gradient(to_left,black_calc(100%-2.5rem),transparent)] sm:scroll-ps-8 sm:ps-8 md:scroll-ps-2 md:ps-2 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => (
          <li key={item.id} className="shrink-0 snap-start">
            <Link
              href={item.href}
              aria-pressed={item.selected}
              aria-current={item.selected ? 'page' : undefined}
              className="group flex min-w-[76px] flex-col items-center gap-2.5 md:min-w-[88px] focus-visible:outline-none!"
            >
              <span
                className={`flex h-[76px] w-[76px] items-center justify-center rounded-full border border-line bg-linen transition-colors group-focus-visible:outline-2 group-focus-visible:outline-offset-[7px] group-focus-visible:outline-brand group-focus-visible:outline-solid md:h-[88px] md:w-[88px] md:group-hover:border-brand ${
                  item.selected ? 'shadow-[0_0_0_3px_var(--color-bg),0_0_0_5px_var(--color-brand)]' : ''
                }`}
              >
                {item.kind === 'all' ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src="/brand/buqja-mark-burgundy.svg" alt="" className="h-12 w-12 md:h-14 md:w-14" />
                ) : (
                  <CategoryIcon kind={item.kind} className="h-11 w-11 md:h-[52px] md:w-[52px]" />
                )}
              </span>
              <span
                className={`whitespace-nowrap text-center font-body text-sm ${item.selected ? 'font-bold text-brand' : 'font-medium text-ink'}`}
              >
                {item.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
