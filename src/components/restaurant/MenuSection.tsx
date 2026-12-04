'use client';

import type { ReactNode } from 'react';
import { useLocale } from '@/i18n';

/**
 * One category of the menu, ruled off as its own rounded card on the quiet page: the name on the left, how many dishes it holds on the
 * right, and the dishes under it as flat rows between hairlines (rows are not cards, so there is no card inside a card and the radii add up:
 * the card's 28 minus the 16 of padding is the photo's 12). The fill is one tonal step above the page and the card has a hairline, so the
 * edge reads in the light theme and in the dark one. Colour is deliberately not used to tell categories apart: it would fight the
 * vegetarian and non-vegetarian marks and the restaurant's own colour.
 *
 * `id` stays `cat-<id>`: the category bar scrolls to it and watches it.
 */
export function MenuSection({ id, title, count, className = '', children }: { id: string; title: string; count: number; className?: string; children: ReactNode }) {
  const { t, number } = useLocale();
  return (
    <section id={`cat-${id}`} aria-labelledby={`cat-title-${id}`} className={className}>
      <div className="overflow-hidden rounded-m3-xl border border-outline-variant bg-surface-container-low" data-testid={`category-section-${id}`}>
        <header className="flex items-baseline justify-between gap-4 px-4 pb-3 pt-5 m3-medium:px-6">
          <h2 id={`cat-title-${id}`} className="m-0 min-w-0 text-m3-title-large">
            {title}
          </h2>
          <p className="m-0 shrink-0 text-m3-label-large text-on-surface-variant" data-testid={`category-count-${id}`}>
            {count === 1 ? t('guestPortal.dishOne') : t('guestPortal.dishMany', { count: number(count) })}
          </p>
        </header>
        {children}
      </div>
    </section>
  );
}
