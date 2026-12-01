'use client';

import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { MenuItem } from '@/lib/services/types';

const SPICE_WORD = ['guestPortal.spiceMild', 'guestPortal.spiceMedium', 'guestPortal.spiceHot', 'guestPortal.spiceExtra'] as const;

/**
 * What else a guest may want to know about a dish: how hot it is and how long it usually takes. Each is an icon and a word,
 * with the field's name read out for screen readers, so nothing depends on colour. Draws nothing when the restaurant gave neither.
 */
export function DishMeta({ item }: { item: Pick<MenuItem, 'spiceLevel' | 'prepMinutes'> }) {
  const { t, number } = useLocale();
  const spice = item.spiceLevel;
  const hasSpice = spice !== null && spice !== undefined && spice >= 0 && spice < SPICE_WORD.length;
  const hasPrep = !!item.prepMinutes && item.prepMinutes > 0;
  if (!hasSpice && !hasPrep) return null;

  return (
    <ul className="m-0 flex list-none flex-wrap items-center gap-x-4 gap-y-1 p-0 text-m3-label-large text-on-surface-variant" data-testid="dish-meta">
      {hasSpice ? (
        <li className="inline-flex items-center gap-1">
          <EntIcon name="local_fire_department" size={18} />
          <span className="sr-only">{t('guestPortal.spiceLevel')}: </span>
          {t(SPICE_WORD[spice])}
        </li>
      ) : null}
      {hasPrep ? (
        <li className="inline-flex items-center gap-1">
          <EntIcon name="schedule" size={18} />
          <span className="sr-only">{t('guestPortal.prepLabel')}: </span>
          {t('guestPortal.prepMinutes', { minutes: number(item.prepMinutes!) })}
        </li>
      ) : null}
    </ul>
  );
}
