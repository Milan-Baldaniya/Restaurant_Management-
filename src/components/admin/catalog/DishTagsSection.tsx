'use client';

import * as React from 'react';
import { EntChip, EntIcon, EntSwitch } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { DISH_BADGES, MAX_BADGES } from '@/lib/menu/options';
import type { DishBadge } from '@/lib/services';
import { BADGE_KEY, px44 } from './catalog-utils';

const CHIP = { minHeight: px44, height: px44 };

/**
 * The tags of a dish: the Popular switch (its own flag, as before) and a chip for each tag a guest may see on the dish, up to three.
 * A chip that is on shows a check, so the state is never colour alone; when three are on, the others are switched off and a line says why.
 */
export function DishTagsSection({
  badges,
  onBadgesChange,
  isPopular,
  onPopularChange,
}: {
  badges: DishBadge[];
  onBadgesChange: (badges: DishBadge[]) => void;
  isPopular: boolean;
  onPopularChange: (isPopular: boolean) => void;
}) {
  const { t, number } = useLocale();
  const full = badges.length >= MAX_BADGES;
  const toggle = (badge: DishBadge) => onBadgesChange(badges.includes(badge) ? badges.filter((b) => b !== badge) : [...badges, badge]);

  return (
    <section aria-labelledby="dish-tags-title" data-testid="dish-tags" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 id="dish-tags-title" className="m-0 text-m3-title-medium">
          {t('adminCatalog.tags.title')}
        </h3>
        <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('adminCatalog.tags.intro', { max: number(MAX_BADGES) })}</p>
      </div>
      <div className="flex flex-col divide-y divide-outline-variant rounded-m3-lg border border-outline-variant px-4 py-1">
        <EntSwitch
          label={t('adminCatalog.dish.popular')}
          supportingText={t('adminCatalog.dish.popularHint')}
          checked={isPopular}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => onPopularChange(e.target.checked)}
        />
      </div>
      <div role="group" aria-label={t('adminCatalog.tags.group')} className="flex flex-wrap gap-2">
        {DISH_BADGES.map((badge) => {
          const on = badges.includes(badge);
          const off = !on && full;
          // A disabled chip is drawn as a plain element, so its checkbox role is told it is disabled.
          return <EntChip key={badge} type="filter" label={t(BADGE_KEY[badge])} selected={on} disabled={off} aria-disabled={off || undefined} onClick={() => toggle(badge)} sx={CHIP} data-testid={`tag-${badge}`} />;
        })}
      </div>
      {full ? (
        <p className="m-0 flex items-start gap-2 text-m3-body-small text-on-surface-variant" data-testid="tags-full">
          <EntIcon name="info" size={18} className="mt-0.5 shrink-0" />
          <span>{t('adminCatalog.tags.full', { max: number(MAX_BADGES) })}</span>
        </p>
      ) : null}
    </section>
  );
}
