'use client';

import * as React from 'react';
import { EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { isLibraryImage } from '@/lib/food-library/library-image';
import { canOrder } from '@/lib/ordering/cart-lines';
import type { Dietary, MenuItem } from '@/lib/services/types';
import { DietaryMarker } from '@/components/restaurant/DietaryMarker';
import { DishMeta } from '@/components/restaurant/DishMeta';
import { GroupSection, IncludedBlock } from '@/components/restaurant/DishOptionsSheet';
import { ComboIncludes, DishBadges, OptionsSummary, useDishPrice } from '@/components/restaurant/DishOptionsInfo';
import { ActionBar, type ActionBarOrder } from './ActionBar';
import { DeepScope } from './DeepScope';
import type { DrawerLayout } from './DrawerLayout';
import { askedGroups, includedGroups, lineTotal, priceShown, sheetStatus, stepQuantity, type SheetDraft } from './DishSheetModel';
import { PlateImage } from './PlateImage';

const DIET_LABEL: Record<Dietary, 'menu.vegShort' | 'menu.nonVegShort' | 'menu.eggShort'> = {
  veg: 'menu.vegShort',
  non_veg: 'menu.nonVegShort',
  egg: 'menu.eggShort',
};

// EntIcon's `light` prop draws the thin line glyphs (weight 300); its type declaration does not list it yet, so it goes in as a spread.
const THIN = { light: true } as const;

const INK = 'text-[color:var(--menu-ink)]';
const INK_MUTED = 'text-[color:var(--menu-ink-muted)]';
const DEEP_RAISED = 'border-[color:var(--menu-deep-raised)] divide-[color:var(--menu-deep-raised)]';

/**
 * What is inside the drawer (docs/menu/CONTRACT-F.md, lane F2), top to bottom: the back arrow, the plate, the dish's name with its marks, then the deep panel with
 * the meta row over a hairline, the description, the option groups (or the plain lists of a Free menu) and, sticky at the foot of the panel, the action row.
 * `layout` only decides where things go: on a phone and in the centred dialog it is one scroll (`sheet-scroll`); from 900 px the plate and name are the left column and
 * the panel the right one, each scrolling by itself.
 *
 * All the decisions live here, unchanged from the first sheet: the draft per dish (kept on a mistaken close, cleared by Order), a body mounted anew for every opening,
 * the double-tap guard, the reasons Order is off, 1 to 99 portions. The caller closes the drawer when `onAdd` returns true.
 */
export function DishSheetBody({
  item,
  titleId,
  categoryIcon,
  orderingEnabled,
  layout,
  initial,
  onDraft,
  onAdd,
  onClose,
}: {
  item: MenuItem;
  titleId: string;
  categoryIcon: string;
  orderingEnabled: boolean;
  layout: DrawerLayout;
  initial: () => SheetDraft;
  onDraft: (draft: SheetDraft) => void;
  onAdd: (item: MenuItem, choiceIds: string[], quantity: number) => boolean;
  onClose: () => void;
}) {
  const { t, locale, currency } = useLocale();
  const [draft, setDraft] = React.useState<SheetDraft>(initial);
  // What the guest has chosen right now, for the handlers: two quick taps arrive before the second render, and each must start from the first one's result.
  const latest = React.useRef(draft);
  // Once the dish is in the order the Order pill goes off until the drawer is opened again, so a second tap during the fade cannot add it twice.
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
  const split = layout === 'split';

  const change = (next: Partial<SheetDraft>) => {
    // After the Order the draft has been cleared: a tap while the drawer fades must not write it back.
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

  // The back arrow follows the scroll: a sticky box with no height, so it takes no room above the plate. It sits on the ground's own colour, so when the deep panel
  // scrolls under it the arrow stays readable, and at rest it looks like a plain arrow.
  const back = (
    <div className="sticky top-0 z-sticky h-0 shrink-0">
      <button
        type="button"
        onClick={onClose}
        aria-label={t('guestDishSheet.back')}
        data-testid="photo-close"
        className="md-state-layer !absolute start-2.5 top-[calc(0.375rem+env(safe-area-inset-top))] inline-flex h-11 w-11 items-center justify-center rounded-m3-full border-0 bg-[color:var(--menu-ground)] p-0 text-[color:var(--menu-accent)] focus-visible:outline-[color:var(--menu-accent)] m3-medium:start-3.5"
      >
        <EntIcon name="arrow_back" size={24} {...THIN} />
      </button>
    </div>
  );

  const hero = (
    <div data-testid="sheet-hero" className={`flex shrink-0 flex-col px-5 pb-6 pt-[calc(3.5rem+env(safe-area-inset-top))] m3-medium:px-6 ${split ? 'my-auto' : ''}`}>
      <div className={`mx-auto m3-medium:w-80 m3-medium:max-w-none ${orderingEnabled && hasOptions ? 'w-[min(52vw,200px)]' : 'w-[min(70vw,264px)]'}`}>
        <PlateImage src={item.imageUrl} icon={categoryIcon} alt={name} sizes="(min-width: 600px) 320px, 264px" dimmed={soldOut} iconSize={96} />
      </div>
      {isLibraryImage(item.imageUrl) ? (
        <p className={`m-0 mt-4 break-words text-center text-m3-body-small ${INK_MUTED}`} data-testid="sheet-library-note">
          {t('guestDishSheet.libraryNote')}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col gap-2">
        <h2 id={titleId} className={`m-0 break-words text-m3-headline-small ${INK}`}>
          {name}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {item.dietary ? (
            <span className="inline-flex items-center gap-1">
              <DietaryMarker type={item.dietary} size={20} />
              <span className={`text-m3-label-large ${INK_MUTED}`}>{t(DIET_LABEL[item.dietary])}</span>
            </span>
          ) : null}
          <DishBadges item={item} variant="menu" />
          {soldOut ? (
            <span className="rounded-m3-sm bg-error-container px-2 py-0.5 text-m3-label-medium text-on-error-container" data-testid="sheet-sold-out">
              {t('menu.soldOut')}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );

  const panel = (
    <div
      data-testid="sheet-panel"
      className={`flex shrink-0 grow flex-col bg-[color:var(--menu-deep)] bg-[image:var(--menu-pattern)] bg-right-bottom pt-5 text-[color:var(--menu-on-deep)] m3-medium:pt-6 ${split ? '' : 'rounded-t-m3-xl'}`}
    >
      {/* What was written for ordinary surfaces (the meta row, the option groups, the combo's "Included", the plain lists of a Free menu) reads right on deep inside the scope. */}
      <DeepScope className="flex flex-col gap-4 px-5 pb-6 m3-medium:px-6">
        <div className={`border-b ${DEEP_RAISED} pb-3 empty:hidden`}>
          <DishMeta item={item} />
        </div>

        {description ? (
          <p className="m-0 break-words text-m3-body-large text-[color:var(--menu-on-deep)]" data-testid="sheet-description">
            {description}
          </p>
        ) : null}

        {orderingEnabled ? (
          hasOptions ? (
            <div className={`flex flex-col divide-y border-t ${DEEP_RAISED}`} data-testid="sheet-options">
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
            <ComboIncludes item={item} className="m-0 break-words text-m3-body-large text-[color:var(--menu-on-deep-muted)]" />
            <OptionsSummary item={item} testId="sheet-options" />
          </>
        )}
      </DeepScope>

      {orderingEnabled ? (
        <ActionBar
          priceText={shown.from ? t('menu.options.from', { price: currency(shown.amount) }) : currency(shown.amount)}
          eachText={draft.quantity > 1 ? t('guestDishSheet.each') : null}
          order={{
            name,
            quantity: draft.quantity,
            onStep: (delta) => change({ quantity: stepQuantity(latest.current.quantity, delta) }),
            addLabel: status.canAdd && status.unit !== null ? t('guestDishSheet.orderWithPrice', { price: currency(lineTotal(status.unit, draft.quantity)) }) : t('guestDishSheet.order'),
            canAdd: status.canAdd && !added,
            onAdd: add,
            note,
          }}
        />
      ) : (
        <ActionBar priceText={readOnlyPrice.text} />
      )}
    </div>
  );

  // A scroller keeps room under the focused control for the sticky action row, so tabbing to the last group does not leave it behind the row.
  const scroller = 'flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain scroll-pb-48';

  if (split) {
    return (
      <div data-testid="drawer" className="grid min-h-0 flex-1 grid-cols-2 grid-rows-[minmax(0,1fr)]">
        <div className={scroller}>
          {back}
          {hero}
        </div>
        <div className={scroller} data-testid="sheet-scroll">
          {panel}
        </div>
      </div>
    );
  }
  return (
    <div data-testid="drawer" className="flex min-h-0 flex-1 flex-col">
      <div className={scroller} data-testid="sheet-scroll">
        {back}
        {hero}
        {panel}
      </div>
    </div>
  );
}
