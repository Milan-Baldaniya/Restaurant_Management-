'use client';

import { useLocale } from '@/i18n';
import type { Dietary } from '@/lib/services/types';

const LABEL: Record<Dietary, 'menu.vegShort' | 'menu.nonVegShort' | 'menu.eggShort'> = {
  veg: 'menu.vegShort',
  non_veg: 'menu.nonVegShort',
  egg: 'menu.eggShort',
};

/**
 * "All, Veg, Non-veg, Egg" as text tabs under the band, the chosen one underlined in `primary`: the reference's sub-tabs. Only the kinds the menu has are shown (the
 * page draws nothing when there is only one kind). They are the filters of the current menu, unchanged: several kinds may be on at once (Veg and Egg), "All" is none of
 * them, and each tab is a toggle button whose state is read out (`aria-pressed`). A tab is 44 px tall and its words may wrap, so a longer Hindi or Gujarati word never clips.
 */
export function DietTabs({ kinds, selected, onToggle, onClear }: { kinds: readonly Dietary[]; selected: ReadonlySet<Dietary>; onToggle: (kind: Dietary) => void; onClear: () => void }) {
  const { t } = useLocale();
  const tab = (on: boolean) =>
    `md-state-layer -mb-px flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-t-m3-sm border-0 border-b-[3px] border-solid bg-transparent px-2 py-2 text-center text-m3-title-small break-words focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-secondary ${
      on ? 'border-primary font-semibold text-on-surface' : 'border-transparent text-on-surface-variant'
    }`;

  return (
    <div role="group" aria-label={t('menu.dietFilter')} data-testid="diet-filters" className="flex gap-1 border-b border-solid border-outline-variant">
      <button type="button" onClick={onClear} aria-pressed={selected.size === 0} data-testid="diet-all" className={tab(selected.size === 0)}>
        {t('guestMenuV2.dietAll')}
      </button>
      {kinds.map((kind) => (
        <button key={kind} type="button" onClick={() => onToggle(kind)} aria-pressed={selected.has(kind)} data-testid={`diet-${kind}`} className={tab(selected.has(kind))}>
          {t(LABEL[kind])}
        </button>
      ))}
    </div>
  );
}
