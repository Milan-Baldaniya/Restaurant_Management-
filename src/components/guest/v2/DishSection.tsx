'use client';

import { useLocale } from '@/i18n';
import type { MenuItem } from '@/lib/services/types';
import { DishCard, type CardOrdering } from './DishCard';
import { isPriorityPlate } from './menu-model';

/**
 * One section of the menu: a heading row (the name in `headline-small`, how many dishes at the right) over a grid of dish cards, 2 columns under 600 px, 3 up to 1023 and 4
 * above, 16 px apart. `id` is the anchor the category band scrolls to and watches (`cat-<id>`, kept clear of the sticky band by `--band-h`); the Popular section has none.
 * `testIdPrefix` is `dish` for a category and `popular` for the Popular section, whose cards show the same dishes again. `firstIndex` is where this section's first card sits
 * among all the cards of the page: the first four plates load at once, the rest lazily.
 */
export function DishSection({
  anchor,
  testId,
  countTestId,
  title,
  items,
  prefix,
  firstIndex,
  categoryIcon,
  ordering,
  onOpen,
}: {
  anchor?: string;
  testId: string;
  countTestId: string;
  title: string;
  items: readonly MenuItem[];
  prefix: 'dish' | 'popular';
  firstIndex: number;
  /** The plate's icon for a dish with no picture: the glyph of the dish's category. */
  categoryIcon: (item: MenuItem) => string;
  ordering: CardOrdering | null;
  onOpen: (item: MenuItem) => void;
}) {
  const { t, number } = useLocale();
  const headingId = `${testId}-title`;
  return (
    <section id={anchor} aria-labelledby={headingId} data-testid={testId} className="scroll-mt-[var(--band-h)]">
      <header className="mb-3 flex items-baseline justify-between gap-4">
        <h2 id={headingId} className="m-0 min-w-0 break-words text-m3-headline-small">
          {title}
        </h2>
        <p className="m-0 shrink-0 text-m3-label-large text-on-surface-variant" data-testid={countTestId}>
          {items.length === 1 ? t('guestPortal.dishOne') : t('guestPortal.dishMany', { count: number(items.length) })}
        </p>
      </header>
      <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 m3-medium:grid-cols-3 lg:grid-cols-4">
        {items.map((item, index) => (
          <li key={item.id} className="min-w-0">
            <DishCard item={item} prefix={prefix} categoryIcon={categoryIcon(item)} priority={isPriorityPlate(firstIndex + index)} ordering={ordering} onOpen={onOpen} />
          </li>
        ))}
      </ul>
    </section>
  );
}
