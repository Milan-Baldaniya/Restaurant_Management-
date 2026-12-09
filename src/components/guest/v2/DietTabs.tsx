'use client';

import { useLocale } from '@/i18n';
import type { Dietary } from '@/lib/services/types';
import { FOCUS_RING } from './layout';

const LABEL: Record<Dietary, 'menu.vegShort' | 'menu.nonVegShort' | 'menu.eggShort'> = {
  veg: 'menu.vegShort',
  non_veg: 'menu.nonVegShort',
  egg: 'menu.eggShort',
};

/** The accent underline of the chosen tab: 2 px, a little wider than the word (6 px each side, counting the word's own 2 px of padding), at the foot of its line. */
const UNDERLINE = `after:absolute after:-inset-x-1 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[var(--menu-accent)] after:content-['']`;

/**
 * "All, Veg, Non-veg, Egg" as plain text tabs spread across the width, under the section's title (the reference's Seafood / Veggie / Meat / Poultry). The chosen tab is
 * bold with a 2 px accent underline a little wider than its word; the others are the muted ink. Only the kinds the menu has are shown (the page draws nothing when there
 * is only one kind).
 *
 * One choice at a time: choosing a kind makes it the only one selected (`onClear`, then `onToggle`), choosing the selected kind again or "All" clears. Each tab is a toggle
 * button whose state is read out (`aria-pressed`), at least 44 px tall; the row wraps rather than clip when a Hindi or Gujarati word is long.
 */
export function DietTabs({ kinds, selected, onToggle, onClear }: { kinds: readonly Dietary[]; selected: ReadonlySet<Dietary>; onToggle: (kind: Dietary) => void; onClear: () => void }) {
  const { t } = useLocale();
  const tab = (on: boolean) =>
    `md-state-layer flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-m3-sm border-0 bg-transparent px-2 text-center text-m3-body-large break-words ${FOCUS_RING} ${
      on ? 'font-semibold text-[color:var(--menu-ink)]' : 'text-[color:var(--menu-ink-muted)]'
    }`;
  const word = (on: boolean) => `relative inline-block px-0.5 ${on ? UNDERLINE : ''}`;
  const choose = (kind: Dietary) => {
    if (selected.has(kind)) {
      onClear();
      return;
    }
    onClear();
    onToggle(kind);
  };

  return (
    <div role="group" aria-label={t('menu.dietFilter')} data-testid="diet-filters" className="flex flex-wrap items-center justify-between gap-x-1">
      <button type="button" onClick={onClear} aria-pressed={selected.size === 0} data-testid="diet-all" className={tab(selected.size === 0)}>
        <span className={word(selected.size === 0)}>{t('guestMenuV2.dietAll')}</span>
      </button>
      {kinds.map((kind) => (
        <button key={kind} type="button" onClick={() => choose(kind)} aria-pressed={selected.has(kind)} data-testid={`diet-${kind}`} className={tab(selected.has(kind))}>
          <span className={word(selected.has(kind))}>{t(LABEL[kind])}</span>
        </button>
      ))}
    </div>
  );
}
