'use client';

import { EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale, type MessageKey } from '@/i18n';
import { badgesToShow, groupIsRequired } from '@/lib/menu/options';
import { fromPrice } from '@/lib/ordering/price-basket';
import type { DishBadge, MenuItem } from '@/lib/services/types';

// The small pieces of a dish's options and tags that the menu row and the menu card both draw, so the two never disagree.

const BADGE_KEY: Record<DishBadge, MessageKey> = {
  best_seller: 'menu.badges.bestSeller',
  chef_special: 'menu.badges.chefSpecial',
  must_try: 'menu.badges.mustTry',
  todays_special: 'menu.badges.todaysSpecial',
  new: 'menu.badges.new',
  combo: 'menu.badges.combo',
  thali: 'menu.badges.thali',
};

/** A dish's options, whatever the data source sent (a stub or an older response may leave the field out). */
export const optionsOf = (item: Pick<MenuItem, 'options'>) => item.options ?? [];

/** True for a dish a guest has to choose something on before it can be ordered, or may add extras to. */
export const isCustomisable = (item: Pick<MenuItem, 'options'>): boolean => optionsOf(item).length > 0;

/**
 * The tags of a dish as small chips: "Popular" first (as before, only while the dish can be ordered), then its tags by priority, at most two in all.
 * Each chip is a word, never colour alone. `variant` only picks the size and fill that match the surface it sits on.
 */
export function DishBadges({ item, variant = 'row' }: { item: MenuItem; variant?: 'row' | 'card' }) {
  const { t } = useLocale();
  const shown = badgesToShow(item.badges ?? [], item.isPopular && item.isAvailable);
  if (shown.length === 0) return null;
  return (
    <>
      {shown.map((badge) =>
        badge === 'popular' ? (
          variant === 'card' ? (
            <span key={badge} data-testid="badge-popular" className="rounded-m3-sm bg-tertiary-container px-2 py-0.5 text-m3-label-medium text-on-tertiary-container">
              {t('menu.popular')}
            </span>
          ) : (
            <span
              key={badge}
              data-testid="badge-popular"
              className="inline-flex items-center gap-1 rounded-m3-sm bg-secondary-container px-2 py-0.5 text-m3-label-large text-on-secondary-container"
            >
              <EntIcon name="star" size={16} fill={1} />
              {t('menu.popular')}
            </span>
          )
        ) : (
          <span
            key={badge}
            data-testid={`badge-${badge}`}
            className={`rounded-m3-sm bg-surface-container-highest px-2 py-0.5 text-on-surface ${variant === 'card' ? 'text-m3-label-medium' : 'text-m3-label-large'}`}
          >
            {t(BADGE_KEY[badge])}
          </span>
        ),
      )}
    </>
  );
}

/** What a dish costs on a menu: "from ₹120" when a required choice (a size) decides the price, else the price itself. */
export function useDishPrice(item: MenuItem): { text: string; from: boolean } {
  const { t, currency } = useLocale();
  const from = optionsOf(item).some(groupIsRequired);
  return { from, text: from ? t('menu.options.from', { price: currency(fromPrice(item)) }) : currency(item.price) };
}

/** The "Customisable" note next to the price of a dish that takes choices: an icon and a word. */
export function CustomisableHint() {
  const { t } = useLocale();
  return (
    <span className="inline-flex items-center gap-1 text-m3-label-large text-on-surface-variant" data-testid="customisable">
      <EntIcon name="tune" size={16} />
      {t('menu.options.customisable')}
    </span>
  );
}

/**
 * The sizes and extras of a dish as plain, read-only lines ("Size: Half ₹120 · Full ₹220"), for a menu that cannot be ordered from (the Free plan).
 * A required single group whose choices cost different amounts is a size: its choices show the dish's full price; every other choice shows what it adds.
 */
export function OptionsSummary({ item, testId }: { item: MenuItem; testId: string }) {
  const { t, locale, currency } = useLocale();
  const groups = optionsOf(item);
  if (groups.length === 0) return null;
  const sizeGroup = groups.find((group) => group.kind === 'single' && groupIsRequired(group) && group.choices.some((choice) => choice.delta > 0));
  const dishName = resolveLocalizedText(item.name, locale);

  return (
    <ul aria-label={t('guestPortal.optionsFor', { name: dishName })} data-testid={testId} className="m-0 flex list-none flex-col gap-1 p-0 text-m3-body-medium text-on-surface-variant">
      {groups.map((group) => (
        <li key={group.id} className="break-words">
          <span className="text-on-surface">{resolveLocalizedText(group.name, locale)}: </span>
          {group.choices
            .map((choice) => {
              const name = resolveLocalizedText(choice.name, locale);
              const price =
                group === sizeGroup
                  ? currency(Math.round((item.price + choice.delta) * 100) / 100)
                  : choice.delta > 0
                    ? t('menu.options.choicePrice', { price: currency(choice.delta) })
                    : '';
              const soldOut = choice.available ? '' : ` (${t('menu.soldOut')})`;
              return `${name}${price ? ` ${price}` : ''}${soldOut}`;
            })
            .join(' · ')}
        </li>
      ))}
    </ul>
  );
}
