'use client';

import type { MenuItem } from '@/lib/services/types';
import { DishCard, shownTagOf } from './DishCard';
import { PAGE_X } from './layout';
import { isPriorityPlate } from './menu-model';

/**
 * The grid of the dishes the page shows (one category, Popular or the search results; docs/menu/guest-v2-spec.md): two columns on a phone with 20 px between them and 24 px
 * between the rows, three from 600 px and four from 840, never wider than 1100 px and centred. The first four plates load at once, the rest lazily.
 * `labelledBy` is the id of the title above it (the section's name).
 */
export function DishSection({
  items,
  labelledBy,
  categoryIcon,
  onOpen,
  prefix = 'dish',
  quietPopular = false,
}: {
  items: readonly MenuItem[];
  labelledBy: string;
  /** The plate's icon for a dish with no picture: the glyph of the dish's category. */
  categoryIcon: (item: MenuItem) => string;
  onOpen: (item: MenuItem) => void;
  prefix?: string;
  /** The Popular page: cards leave out the "Popular" line (every dish there is). */
  quietPopular?: boolean;
}) {
  // One tag line in the grid and every card keeps a line for it, so no name starts a line lower than its neighbour's.
  const reserveTag = items.some((item) => shownTagOf(item, quietPopular) !== null);
  return (
    <section aria-labelledby={labelledBy} data-testid="dish-grid" className={PAGE_X}>
      <ul className="m-0 mx-auto grid max-w-[1100px] list-none grid-cols-2 gap-x-5 gap-y-6 p-0 m3-medium:grid-cols-3 m3-expanded:grid-cols-4">
        {items.map((item, index) => (
          <li key={item.id} className="min-w-0">
            <DishCard item={item} prefix={prefix} categoryIcon={categoryIcon(item)} priority={isPriorityPlate(index)} onOpen={onOpen} quietPopular={quietPopular} reserveTag={reserveTag} />
          </li>
        ))}
      </ul>
    </section>
  );
}
