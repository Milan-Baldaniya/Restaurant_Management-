'use client';

import * as React from 'react';
// MUI's own Dialog, not EntDialog: EntDialog is a title, a padded body and a row of text buttons, and this sheet is a plate that bleeds to the edge, a scrolling
// body and a deep bar that never scrolls away. MUI still owns the focus trap, Escape, the inert page behind it and giving focus back to what opened it.
import { Dialog } from '@mui/material';
import { EntIcon, useWindowSizeClass } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { isLibraryImage } from '@/lib/food-library/library-image';
import { canOrder } from '@/lib/ordering/cart-lines';
import type { Dietary, MenuItem } from '@/lib/services/types';
import { DietaryMarker } from '@/components/restaurant/DietaryMarker';
import { DishMeta } from '@/components/restaurant/DishMeta';
import { GroupSection, IncludedBlock } from '@/components/restaurant/DishOptionsSheet';
import { ComboIncludes, DishBadges, OptionsSummary, useDishPrice } from '@/components/restaurant/DishOptionsInfo';
import { ActionBar, type ActionBarOrder } from './ActionBar';
import { askedGroups, includedGroups, lineTotal, priceShown, sheetStatus, startingDraft, stepQuantity, type SheetDraft } from './DishSheetModel';
import { PlateImage } from './PlateImage';

const DIET_LABEL: Record<Dietary, 'menu.vegShort' | 'menu.nonVegShort' | 'menu.eggShort'> = {
  veg: 'menu.vegShort',
  non_veg: 'menu.nonVegShort',
  egg: 'menu.eggShort',
};

export interface DishSheetProps {
  /** The dish to show. It may stay set after the sheet closes, so the sheet can fade away with its content. */
  item: MenuItem | null;
  open: boolean;
  onClose: () => void;
  /** The glyph of the dish's category: what the plate shows when the dish has no picture. */
  categoryIcon: string;
  /** False on a Free menu: the sheet only shows the dish (no choices, no quantity, no Add). */
  orderingEnabled: boolean;
  /**
   * Puts `quantity` of the dish with these choices into the order. Returns whether it went in; the sheet leaves closing itself to the caller, which closes it
   * on true (the sheet then clears what the guest chose).
   */
  onAdd: (item: MenuItem, choiceIds: string[], quantity: number) => boolean;
}

function SheetBody({
  item,
  titleId,
  categoryIcon,
  orderingEnabled,
  initial,
  onDraft,
  onAdd,
  onClose,
}: {
  item: MenuItem;
  titleId: string;
  categoryIcon: string;
  orderingEnabled: boolean;
  initial: () => SheetDraft;
  onDraft: (draft: SheetDraft) => void;
  onAdd: DishSheetProps['onAdd'];
  onClose: () => void;
}) {
  const { t, locale, currency } = useLocale();
  const [draft, setDraft] = React.useState<SheetDraft>(initial);
  // What the guest has chosen right now, for the handlers: two quick taps arrive before the second render, and each must start from the first one's result.
  const latest = React.useRef(draft);
  // Once the dish is in the order the Add pill goes off until the sheet is opened again, so a second tap during the fade cannot add it twice.
  const addedRef = React.useRef(false);
  const [added, setAdded] = React.useState(false);
  const readOnlyPrice = useDishPrice(item);

  const name = resolveLocalizedText(item.name, locale);
  const description = resolveLocalizedText(item.description, locale);
  const soldOut = !canOrder(item);
  const status = sheetStatus(item, draft.choices);
  const shown = priceShown(item, draft.choices);
  const included = includedGroups(item);
  const asked = askedGroups(item);
  const hasOptions = included.length > 0 || asked.length > 0;

  const change = (next: Partial<SheetDraft>) => {
    // After the Add the draft has been cleared: a tap while the sheet fades must not write it back.
    if (addedRef.current) return;
    const merged = { ...latest.current, ...next };
    latest.current = merged;
    setDraft(merged);
    onDraft(merged);
  };

  const add = () => {
    if (addedRef.current || !sheetStatus(item, latest.current.choices).canAdd) return;
    if (onAdd(item, latest.current.choices, latest.current.quantity)) {
      addedRef.current = true;
      setAdded(true);
    }
  };

  const note: ActionBarOrder['note'] =
    status.reason === 'sold-out'
      ? { testId: 'option-blocked', text: t('guestDishSheet.soldOutNow') }
      : status.reason === 'blocked'
        ? { testId: 'option-blocked', text: t('guestPortal.blockedNote', { names: status.blocked.map((blocked) => resolveLocalizedText(blocked, locale)).join(', ') }) }
        : status.reason === 'missing'
          ? { testId: 'option-missing', text: t('guestPortal.stillToChoose', { groups: status.missing.map((group) => resolveLocalizedText(group.name, locale)).join(', ') }) }
          : null;

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" data-testid="sheet-scroll">
        {/* A back arrow that follows the scroll: a sticky box with no height, so it takes no room above the plate. */}
        <div className="sticky top-0 z-sticky h-0">
          <button
            type="button"
            onClick={onClose}
            aria-label={t('guestDishSheet.back')}
            data-testid="photo-close"
            className="md-state-layer absolute start-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-m3-full border-0 bg-surface-container-high p-0 text-on-surface"
          >
            <EntIcon name="arrow_back" size={24} />
          </button>
        </div>

        <div className="flex flex-col items-center gap-3 px-6 pt-6">
          <div className="w-60 max-w-full">
            <PlateImage src={item.imageUrl} icon={categoryIcon} alt={name} sizes="240px" dimmed={soldOut} iconSize={96} className="shadow-m3-2" />
          </div>
          {isLibraryImage(item.imageUrl) ? (
            <p className="m-0 max-w-prose break-words text-center text-m3-body-small text-on-surface-variant" data-testid="sheet-library-note">
              {t('guestDishSheet.libraryNote')}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-4 px-6 pb-6 pt-5">
          <div className="flex flex-col gap-2">
            <h2 id={titleId} className="m-0 break-words text-m3-headline-small text-on-surface">
              {name}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {item.dietary ? (
                <span className="inline-flex items-center gap-1">
                  <DietaryMarker type={item.dietary} size={20} />
                  <span className="text-m3-label-large text-on-surface-variant">{t(DIET_LABEL[item.dietary])}</span>
                </span>
              ) : null}
              <DishBadges item={item} variant="card" />
              {soldOut ? (
                <span className="rounded-m3-sm bg-error-container px-2 py-0.5 text-m3-label-medium text-on-error-container" data-testid="sheet-sold-out">
                  {t('menu.soldOut')}
                </span>
              ) : null}
            </div>
          </div>

          {description ? (
            <p className="m-0 break-words text-m3-body-large text-on-surface" data-testid="sheet-description">
              {description}
            </p>
          ) : null}
          <DishMeta item={item} />

          {orderingEnabled ? (
            hasOptions ? (
              <div className="flex flex-col divide-y divide-outline-variant border-t border-outline-variant" data-testid="sheet-options">
                {included.length > 0 ? (
                  <div className="py-4">
                    <IncludedBlock groups={included} />
                  </div>
                ) : null}
                {asked.map((group) => (
                  <div key={group.id} className="py-4">
                    <GroupSection group={group} selected={draft.choices} onChange={(choices) => change({ choices })} />
                  </div>
                ))}
              </div>
            ) : null
          ) : (
            <>
              <ComboIncludes item={item} className="m-0 break-words text-m3-body-large text-on-surface-variant" />
              <OptionsSummary item={item} testId="sheet-options" />
            </>
          )}
        </div>
      </div>

      {orderingEnabled ? (
        <ActionBar
          priceText={shown.from ? t('menu.options.from', { price: currency(shown.amount) }) : currency(shown.amount)}
          eachText={draft.quantity > 1 ? t('guestDishSheet.each') : null}
          order={{
            name,
            quantity: draft.quantity,
            onStep: (delta) => change({ quantity: stepQuantity(latest.current.quantity, delta) }),
            addLabel: status.canAdd && status.unit !== null ? t('menu.options.addWithPrice', { price: currency(lineTotal(status.unit, draft.quantity)) }) : t('menu.add'),
            canAdd: status.canAdd && !added,
            onAdd: add,
            note,
          }}
        />
      ) : (
        <ActionBar priceText={readOnlyPrice.text} />
      )}
    </>
  );
}

/**
 * The dish, large (docs/menu/guest-v2-spec.md, section 3 item 8): the plate, the name, its tags, the description and the meta, then what the guest can choose,
 * and a deep bar at the foot with the price, the quantity pill and the Add pill. It replaces the option sheet of the old menu and works for every dish, with
 * options or without. The whole screen on a phone (a back arrow at the top left), a dialog of at most 480 px from 600 px. On a Free menu (`orderingEnabled`
 * false) it only shows the dish: the bar holds the price and nothing else.
 *
 * What the guest chose is kept when the sheet is closed by mistake (Escape, the back arrow, the backdrop) and comes back when it is opened for the same dish; it is
 * cleared once the dish is added. A new body is mounted for every opening, so a sheet that stayed mounted never starts from what was chosen before the Add.
 * Focus goes back to what opened the sheet (MUI's focus trap), which is the plate button or the round plus of the card.
 */
export function DishSheet({ item, open, onClose, categoryIcon, orderingEnabled, onAdd }: DishSheetProps) {
  const titleId = React.useId();
  const compact = useWindowSizeClass() === 'compact';
  // One draft per dish, for as long as the menu page lives.
  const [drafts] = React.useState(() => new Map<string, SheetDraft>());
  const [opening, setOpening] = React.useState(0);
  const [wasOpen, setWasOpen] = React.useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setOpening((n) => n + 1);
  }
  // The dish a caller that sets `item` to null as it closes would otherwise take out from under the fade.
  const [last, setLast] = React.useState<MenuItem | null>(item);
  if (item && item !== last) setLast(item);
  const shown = item ?? last;

  // The dialog semantics go on the paper, named by the dish's name (the same contract as EntDialog). The type of a slot leaves out `data-testid`, so it is a plain object.
  const paper: Record<string, unknown> = {
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': titleId,
    'data-testid': 'option-sheet',
    sx: {
      // Only the body scrolls: the plate and the text move, the bar stays.
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      bgcolor: 'm3.surface',
      backgroundImage: 'none',
      ...(compact ? null : { width: '100%', maxWidth: 480, maxHeight: 'min(calc(100% - 48px), 760px)' }),
    },
  };

  return (
    <Dialog
      open={open && shown !== null}
      onClose={() => onClose()}
      fullScreen={compact}
      maxWidth={false}
      aria-labelledby={titleId}
      slotProps={{ paper }}
    >
      {shown ? (
        <SheetBody
          key={`${shown.id}:${opening}`}
          item={shown}
          titleId={titleId}
          categoryIcon={categoryIcon}
          orderingEnabled={orderingEnabled}
          initial={() => startingDraft(shown, drafts.get(shown.id))}
          onDraft={(draft) => drafts.set(shown.id, draft)}
          onAdd={(dish, choiceIds, quantity) => {
            const done = onAdd(dish, choiceIds, quantity);
            if (done) drafts.delete(dish.id);
            return done;
          }}
          onClose={onClose}
        />
      ) : null}
    </Dialog>
  );
}
