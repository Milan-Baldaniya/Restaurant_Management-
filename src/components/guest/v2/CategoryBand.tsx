'use client';

import * as React from 'react';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { categoryIconOf } from '@/lib/menu/category-icons';
import type { MenuCategory } from '@/lib/services/types';
import { FOCUS_RING_ON_DEEP } from './layout';
import { POPULAR_ID } from './menu-model';
import { ThinIcon } from './ThinIcon';

/**
 * The deep band of category tabs (docs/menu/guest-v2-spec.md, section 1): sticky at the top of the page, the full width of the page column, the menu's deep colour with
 * its faint pattern, corners of 4 px, 56 px high. Each tab is a thin line icon (24 px) over a 12 px label, centred; Popular (a star) comes first when `withPopular`.
 * The chosen tab is `on-deep` and bold, the others `on-deep-muted` and regular: no circle, no pill, no change of background (`aria-current` and `data-category-active`
 * say it to everything that is not colour). While the search results are shown nothing is chosen (`activeId` undefined).
 *
 * The tabs are equal widths (at least 72 px) while they fit; when they do not the band scrolls sideways with no visible scrollbar. A label wraps to two lines (a Hindi or
 * Gujarati name is longer) and the band grows with it; a name that needs more than two is cut with an ellipsis (the title under the band says it whole once chosen). `onHeight` reports the band's real height so the page knows how far to stay clear of it.
 */
export function CategoryBand({
  categories,
  withPopular,
  activeId,
  onSelect,
  onHeight,
}: {
  categories: readonly MenuCategory[];
  withPopular: boolean;
  /** The chosen tab: a category's id, `POPULAR_ID`, or undefined when none is chosen (search results). */
  activeId: string | undefined;
  onSelect: (id: string) => void;
  onHeight: (px: number) => void;
}) {
  const { t, locale } = useLocale();
  const ref = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const report = () => onHeight(Math.ceil(el.getBoundingClientRect().height));
    report();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(report);
    observer.observe(el);
    return () => observer.disconnect();
  }, [onHeight]);

  const tabs = [
    ...(withPopular ? [{ id: POPULAR_ID, label: t('menu.popular'), icon: 'star' }] : []),
    ...categories.map((category) => ({ id: category.id, label: resolveLocalizedText(category.name, locale), icon: categoryIconOf(category) })),
  ];

  return (
    <nav ref={ref} aria-label={t('menu.categories')} data-testid="category-band" className="sticky top-0 z-sticky w-full rounded-m3-xs bg-[var(--menu-deep)] bg-[image:var(--menu-pattern)]">
      <div className="no-scrollbar flex min-h-14 overflow-x-auto rounded-m3-xs">
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          return (
            // `data-category-active` is what `useMenuBrowse` scrolls into view in the band when the chosen category changes.
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelect(tab.id)}
              aria-current={active ? 'true' : undefined}
              data-category-active={active ? 'true' : undefined}
              data-testid={`category-${tab.id}`}
              className={`md-state-layer flex min-h-14 min-w-[72px] flex-1 shrink-0 cursor-pointer flex-col items-center justify-start gap-0.5 rounded-m3-xs border-0 bg-transparent px-1 pb-1.5 pt-2 ${FOCUS_RING_ON_DEEP} ${
                active ? 'text-[color:var(--menu-on-deep)]' : 'text-[color:var(--menu-on-deep-muted)]'
              }`}
            >
              <ThinIcon name={tab.icon} size={24} />
              {/* The weight is on the label itself: the type utility sets its own, which would override one set on the button. */}
              <span className={`line-clamp-2 break-words text-center text-m3-label-medium ${active ? 'font-semibold' : ''}`}>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
