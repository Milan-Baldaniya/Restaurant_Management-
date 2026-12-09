'use client';

import * as React from 'react';
import { EntBottomSheet, EntIcon, EntIconButton, type EntBottomSheetProps } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { MenuCategory, Offer } from '@/lib/services/types';
import { FOCUS_RING_INSET, PAGE_X } from './layout';
import { offerWords, rankOffers } from './menu-model';

// EntBottomSheet forwards `sx` and `slotProps` to MUI's SwipeableDrawer, but its type declaration leaves them out (see DishOptionsSheet).
type SheetProps = EntBottomSheetProps & { sx?: any; slotProps?: Record<string, any> };
const Sheet = EntBottomSheet as React.ComponentType<SheetProps>;

const px44 = (theme: any) => theme.spacing(11);

/**
 * The live offers as one thin strip under the top bar (docs/menu/guest-v2-spec.md): the best offer in words ("Buy 1 Get 1 free on Hara bhara kebab") and "+2 more" when
 * there are others, in `label-large` on the menu's raised ground. The strip is 44 px high, not the contract's 40, so it is a full touch target. A tap opens a small sheet
 * that lists every offer: what it does, what it counts and its conditions, and the code a guest must type (an offer that applies by itself says so instead and shows no
 * code, as the offer chips of the current menu do). Nothing is drawn when no offer is live. The words are built from each offer's own fields; the owner's title is kept for
 * screen readers. The sheet is a dialog in the body, so it keeps the standard surfaces of the design system.
 */
export function OfferLine({ offers, categories, ordering }: { offers: readonly Offer[]; categories: readonly MenuCategory[]; ordering: boolean }) {
  const { t, locale, number, currency } = useLocale();
  const [open, setOpen] = React.useState(false);
  const titleId = React.useId();
  if (offers.length === 0) return null;

  const words = rankOffers(offers).map((offer) => offerWords(offer, categories, { t, locale, number, currency }));
  const [best] = words;
  const more = words.length - 1;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        data-testid="offers"
        className={`md-state-layer flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-none border-0 bg-[var(--menu-ground-raised)] py-1 text-start text-m3-label-large text-[color:var(--menu-ink)] ${PAGE_X} ${FOCUS_RING_INSET}`}
      >
        <EntIcon name="sell" size={20} color="var(--menu-accent)" />
        <span className="min-w-0 flex-1 line-clamp-2 break-words" data-testid="offer-best">
          {best!.line}
        </span>
        {more > 0 ? (
          <span className="shrink-0 text-[color:var(--menu-ink-muted)]" data-testid="offer-more">
            {t('guestMenuV2.offerMore', { count: number(more) })}
          </span>
        ) : null}
        <EntIcon name="chevron_right" size={20} color="var(--menu-ink-muted)" />
      </button>

      <Sheet
        open={open}
        modal
        onClose={() => setOpen(false)}
        slotProps={{ paper: { role: 'dialog', 'aria-modal': true, 'aria-labelledby': titleId, 'data-testid': 'offers-sheet' } }}
        // The "Resize" handle of the bottom sheet is a 32x4 control that does nothing: it would be a stray tab stop.
        sx={{ '&& .MuiDrawer-paper > :first-of-type': { display: 'none' } }}
      >
        <div className="flex flex-col gap-3 pb-2 pt-4">
          <div className="flex items-center justify-between gap-2 ps-2">
            <h2 id={titleId} className="m-0 min-w-0 text-m3-title-large">
              {t('guestPortal.offersTitle')}
            </h2>
            <EntIconButton icon="close" label={t('common.close')} onClick={() => setOpen(false)} data-testid="offers-close" sx={{ width: px44, height: px44 }} />
          </div>
          {/* The sheet's corners are 28 px and its sides 16 px of padding, so the rows inside it are 12 px: the same steps, nested. */}
          <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="offers-list">
            {words.map((w) => (
              <li key={w.code} data-testid={`offer-item-${w.code}`} className="flex flex-col gap-1 rounded-m3-md bg-surface-container px-4 py-3 text-on-surface">
                <p className="m-0 break-words text-m3-title-small font-medium" data-testid="offer-headline">
                  {w.headline}
                </p>
                {w.details ? (
                  <p className="m-0 break-words text-m3-body-medium text-on-surface-variant" data-testid="offer-details">
                    {w.details}
                  </p>
                ) : null}
                {w.typedCode ? (
                  <p className="m-0 w-fit rounded-m3-sm border border-outline px-2 py-0.5 font-mono text-m3-label-large" data-testid="offer-typed-code">
                    {t('menu.offerCode', { code: w.typedCode })}
                  </p>
                ) : ordering ? (
                  <p className="m-0 text-m3-label-large text-on-surface-variant" data-testid="offer-auto">
                    {t('guestMenuV2.offerAuto')}
                  </p>
                ) : null}
                {w.title && w.headline !== w.title ? <span className="sr-only">{t('guestPortal.offerPlaced', { title: w.title })}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      </Sheet>
    </>
  );
}
