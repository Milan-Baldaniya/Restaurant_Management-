'use client';

import { EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale, type Locale } from '@/i18n';
import { describeOffer, type OfferHeadline, type OfferScopeText } from '@/lib/ordering/offer-text';
import type { MenuCategory, Offer } from '@/lib/services/types';

/** The names of what an offer counts, in the guest's language: "Butter naan", "Paneer tikka, Corn chaat +2", "Starters". Null for the whole order. */
export function scopeNames(scope: OfferScopeText | null, locale: Locale, count: (n: number) => string, separator = ', '): string | null {
  if (!scope || scope.kind === 'whole') return null;
  if (scope.kind === 'category') return resolveLocalizedText(scope.name, locale);
  const names = scope.names.map((name) => resolveLocalizedText(name, locale)).join(separator);
  return scope.more > 0 ? `${names} +${count(scope.more)}` : names;
}

/**
 * One chip per live offer, on the menu a guest reads before ordering. Each says what the offer does in words built from the offer's own fields
 * (Buy 1 Get 1 free, Buy 2 Get 1 free, Buy 1 get 1 at 50% off, 10% off on Rs 500 or more), then what it counts and its conditions; the owner's title is read out
 * for screen readers. An offer a guest must type a code for shows the code; one that applies by itself shows none (the guest never types it).
 * `tone` follows the page: tonal for the ordering menu, outlined for the menu-only page.
 */
export function OfferChips({ offers, categories, tone = 'tonal', label }: { offers: readonly Offer[]; categories: readonly MenuCategory[]; tone?: 'tonal' | 'outlined'; label?: string }) {
  const { t, locale, number, currency } = useLocale();
  if (offers.length === 0) return null;

  const headlineText = (h: OfferHeadline): string => {
    switch (h.id) {
      case 'buyGetFree':
        return t('guestPortal.chipBuyGetFree', { buy: number(h.buy), get: number(h.get) });
      case 'buyGetPercent':
        return t('guestPortal.chipBuyGetPercent', { buy: number(h.buy), get: number(h.get), percent: number(h.percent) });
      case 'percentOff':
        return t('guestPortal.chipPercent', { percent: number(h.percent) });
      case 'percentOffMin':
        return t('guestPortal.chipPercentMin', { percent: number(h.percent), amount: currency(h.amount) });
    }
  };

  return (
    <ul aria-label={label} className="m-0 flex list-none flex-wrap gap-2 p-0" data-testid="offers">
      {offers.map((offer) => {
        const info = describeOffer(offer, categories);
        const title = resolveLocalizedText(offer.title, locale);
        const headline = info.headline ? headlineText(info.headline) : title;
        const names = scopeNames(info.scope, locale, number);
        const details = [
          info.scope ? (names ? t('guestPortal.chipScopeOn', { names }) : t('guestPortal.chipScopeAny')) : null,
          info.minSubtotal !== null ? t('guestPortal.chipMinOrder', { amount: currency(info.minSubtotal) }) : null,
          info.maxDiscount !== null ? t('guestPortal.chipUpTo', { amount: currency(info.maxDiscount) }) : null,
        ].filter((part): part is string => part !== null);
        const surface = tone === 'tonal' ? 'bg-tertiary-container text-on-tertiary-container' : 'border border-outline-variant bg-surface-container-low text-on-surface';
        return (
          <li key={offer.code} data-testid={`offer-chip-${offer.code}`} className={`flex min-w-0 max-w-full items-start gap-3 rounded-m3-md px-4 py-3 ${surface}`}>
            <EntIcon name="sell" size={24} className="mt-0.5" color={tone === 'tonal' ? undefined : 'var(--md-sys-color-primary)'} />
            <div className="flex min-w-0 flex-col gap-1">
              <p className="m-0 break-words text-m3-title-small font-medium" data-testid="offer-headline">{headline}</p>
              {details.length > 0 ? <p className={`m-0 break-words text-m3-body-medium ${tone === 'tonal' ? '' : 'text-on-surface-variant'}`} data-testid="offer-details">{details.join(' · ')}</p> : null}
              {info.typedCode ? (
                <p className="m-0 w-fit rounded-m3-sm border border-current px-2 py-0.5 font-mono text-m3-label-large" data-testid="offer-typed-code">{t('menu.offerCode', { code: info.typedCode })}</p>
              ) : null}
              {title && info.headline ? <span className="sr-only">{t('guestPortal.offerPlaced', { title })}</span> : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
