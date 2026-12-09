'use client';

import * as React from 'react';
import { EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { categoryIconOf } from '@/lib/menu/category-icons';
import type { MenuCategory } from '@/lib/services/types';

/**
 * The deep band of category tabs, sticky at the top while the menu scrolls: the restaurant's `primary` with `on-primary`, one of the three strong colours of the page
 * (the band, the tiles and the plates). Each tab is a 56 px round button holding the category's icon, with its name under it in at most two lines; the chosen tab is
 * the circle inverted (an `on-primary` circle, a `primary` glyph) and a bold name. The band scrolls sideways when the categories do not fit; the page follows the scroll
 * (`activeId`, scroll-spy in `useMenuBrowse`) and a tap scrolls to the section (`onSelect`).
 *
 * `onHeight` reports the band's real height (it grows with a script that needs taller lines), so the sections know how far to stay clear of it.
 * The wrapper is the page's colour with 8 px above and below, so dishes scrolling under the band never show at its sides; the band's 16 px corners are
 * the tabs' 8 px corners plus the band's 8 px of padding, nested.
 */
export function CategoryBand({
  categories,
  activeId,
  onSelect,
  onHeight,
}: {
  categories: readonly MenuCategory[];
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

  return (
    <nav ref={ref} aria-label={t('menu.categories')} data-testid="category-band" className="sticky top-0 z-sticky -mx-4 bg-surface px-4 py-2 m3-medium:-mx-6 m3-medium:px-6">
      <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-m3-lg bg-primary p-2 text-on-primary">
        {categories.map((category) => {
          const active = category.id === activeId;
          return (
            // The attribute is what `useMenuBrowse` scrolls into view in the band as the page moves.
            <span key={category.id} data-category-active={active ? 'true' : undefined} className="shrink-0">
              <button
                type="button"
                onClick={() => onSelect(category.id)}
                aria-current={active ? 'true' : undefined}
                data-testid={`category-${category.id}`}
                className="md-state-layer flex w-[72px] flex-col items-center gap-1 rounded-m3-sm border-0 bg-transparent px-1 py-1 text-on-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-on-primary"
              >
                <span className={`flex h-14 w-14 items-center justify-center rounded-full ${active ? 'bg-on-primary text-primary' : 'text-on-primary/80'}`}>
                  <EntIcon name={categoryIconOf(category)} size={28} fill={active ? 1 : 0} />
                </span>
                {/* Two lines are kept for the name whatever it is, so the band is as tall for "Breads" as for "South Indian". */}
                <span className={`line-clamp-2 min-h-[calc(2*var(--md-sys-typescale-label-medium-line-height))] break-words text-center text-m3-label-medium ${active ? 'font-semibold' : ''}`}>
                  {resolveLocalizedText(category.name, locale)}
                </span>
              </button>
            </span>
          );
        })}
      </div>
    </nav>
  );
}
