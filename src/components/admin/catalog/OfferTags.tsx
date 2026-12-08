'use client';

import * as React from 'react';
import { EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import type { MenuCategory, Offer } from '@/lib/services';
import { offerScopeInfo } from './offer-form';

const CHIP = 'inline-flex max-w-full items-center gap-1 rounded-m3-sm px-2 py-1 text-m3-label-medium';
const NEUTRAL = 'bg-surface-container-highest text-on-surface-variant';
const WARNING = 'bg-warning-container text-on-warning-container';
const AUTOMATIC = 'bg-secondary-container text-on-secondary-container';

/**
 * What an offer counts, and whether it applies by itself, as two chips on its row: "Whole menu" / "Category: Starters" / "3 dishes", and "Automatic". A
 * category or the dishes that have left the menu are said so in the warning colour (an offer that counts nothing gives nothing). `menu` is null while the
 * menu is not known: the chips then say only what the offer itself says.
 */
export function OfferTags({ offer, menu }: { offer: Offer; menu: MenuCategory[] | null }) {
  const { t, locale, number } = useLocale();
  const info = offerScopeInfo(offer, menu);

  let scope: { icon: string; word: string; warn: boolean };
  if (info.kind === 'all') scope = { icon: 'menu_book', word: t('adminCatalog.offers.tagWholeMenu'), warn: false };
  else if (info.kind === 'category') {
    scope = info.gone
      ? { icon: 'warning', word: t('adminCatalog.offers.tagCategoryGone'), warn: true }
      : { icon: 'category', word: info.name ? t('adminCatalog.offers.tagCategory', { name: resolveLocalizedText(info.name, locale) }) : t('adminCatalog.offers.scopeCategory'), warn: false };
  } else {
    scope = info.gone
      ? { icon: 'warning', word: t('adminCatalog.offers.tagDishesGone'), warn: true }
      : { icon: 'restaurant', word: info.count === 1 ? t('adminCatalog.menu.dishOne') : t('adminCatalog.menu.dishMany', { count: number(info.count) }), warn: false };
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className={`${CHIP} ${scope.warn ? WARNING : NEUTRAL}`} data-testid="offer-scope" data-scope={info.kind}>
        <EntIcon name={scope.icon} size={18} />
        {scope.word}
      </span>
      {offer.autoApply === true ? (
        <span className={`${CHIP} ${AUTOMATIC}`} data-testid="offer-automatic">
          {t('adminCatalog.offers.tagAuto')}
        </span>
      ) : null}
    </div>
  );
}
