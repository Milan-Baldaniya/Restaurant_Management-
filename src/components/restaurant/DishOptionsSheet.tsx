'use client';

import * as React from 'react';
import Image from 'next/image';
import { EntBottomSheet, EntButton, EntCheckbox, EntIcon, EntIconButton, EntRadio, useWindowSizeClass, type EntBottomSheetProps } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { groupIsRequired } from '@/lib/menu/options';
import { blockedBy, canOrder, clearGroup, isIncludedGroup, missingGroups, partLabel, pickChoice, startingChoices } from '@/lib/ordering/cart-lines';
import { resolveOptions } from '@/lib/ordering/price-basket';
import type { ItemOptionChoice, ItemOptionGroup, MenuItem } from '@/lib/services/types';
import { DietaryMarker } from './DietaryMarker';

// EntBottomSheet forwards `sx` and `slotProps` to MUI's SwipeableDrawer, but its type declaration leaves them out.
type SheetProps = EntBottomSheetProps & { sx?: any; slotProps?: Record<string, any> };
const Sheet = EntBottomSheet as React.ComponentType<SheetProps>;

const px44 = (theme: any) => theme.spacing(11);
const px56 = (theme: any) => theme.spacing(14);

type Translate = ReturnType<typeof useLocale>['t'];

/** "Choose 1", "Choose up to 3", "Choose 2 to 3": what the group asks for, in words (the Required / Optional chip beside it says whether it may be skipped). */
function groupHint(group: ItemOptionGroup, t: Translate, number: (n: number) => string): string {
  if (group.kind === 'single') return t('menu.options.chooseOne');
  if (group.min === 0) return t('menu.options.chooseUpTo', { max: number(group.max) });
  if (group.min === group.max) return group.min === 1 ? t('menu.options.chooseOne') : t('guestPortal.chooseExactly', { count: number(group.min) });
  return t('menu.options.chooseBetween', { min: number(group.min), max: number(group.max) });
}

/**
 * What a linked choice shows besides its name: the dish's small picture (when the menu has one) and its veg / non-veg mark, so a guest picking the burger of a
 * combo sees the dish they know. A typed choice (a size, an extra) has neither. The picture is decoration; the dish's name is the label.
 */
function PartLook({ choice, soldOut }: { choice: Pick<ItemOptionChoice, 'imageUrl' | 'dietary'>; soldOut: boolean }) {
  return (
    <>
      {choice.imageUrl ? (
        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-m3-sm bg-surface-container-high" data-testid="option-part-photo">
          <Image src={choice.imageUrl} alt="" fill unoptimized sizes="40px" className={`object-cover ${soldOut ? 'grayscale' : ''}`} />
        </span>
      ) : null}
      {choice.dietary ? <DietaryMarker type={choice.dietary} size={18} /> : null}
    </>
  );
}

function SoldOutMark() {
  const { t } = useLocale();
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-m3-label-large text-on-surface-variant" data-testid="option-sold-out">
      <EntIcon name="block" size={16} />
      {t('menu.soldOut')}
    </span>
  );
}

function ChoiceRow({ group, choice, checked, atLimit, onPick }: { group: ItemOptionGroup; choice: ItemOptionChoice; checked: boolean; atLimit: boolean; onPick: () => void }) {
  const { t, locale, currency } = useLocale();
  // A dish of the menu inside a combo carries its count ("Roti x2"); a typed choice has none.
  const name = partLabel(resolveLocalizedText(choice.name, locale), choice.qty);
  const disabled = !choice.available || (group.kind === 'multi' && !checked && atLimit);
  return (
    <label
      data-testid={`option-choice-${choice.id}`}
      data-checked={checked ? 'true' : 'false'}
      data-available={choice.available ? 'true' : 'false'}
      className={`md-state-layer relative flex min-h-12 items-center gap-2 rounded-m3-md pe-3 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
    >
      {group.kind === 'single' ? (
        <EntRadio checked={checked} disabled={disabled} name={group.id} value={choice.id} onChange={onPick} />
      ) : (
        <EntCheckbox checked={checked} disabled={disabled} name={group.id} value={choice.id} onChange={onPick} />
      )}
      <PartLook choice={choice} soldOut={!choice.available} />
      <span className={`min-w-0 flex-1 break-words text-m3-body-large ${disabled ? 'text-on-surface-variant' : 'text-on-surface'}`}>{name}</span>
      {!choice.available ? <SoldOutMark /> : null}
      {choice.delta > 0 ? (
        <span className="shrink-0 font-mono text-m3-body-large tabular-nums text-on-surface-variant" data-testid={`option-price-${choice.id}`}>
          {t('menu.options.choicePrice', { price: currency(choice.delta) })}
        </span>
      ) : null}
    </label>
  );
}

/**
 * The dishes a combo always comes with, as lines with a tick instead of radio buttons the guest would have to understand: they are chosen already and cannot be
 * taken off. A part that is sold out says so (and the combo cannot be added then: see the note in the footer).
 */
export function IncludedBlock({ groups }: { groups: ItemOptionGroup[] }) {
  const { t, locale, currency } = useLocale();
  const headingId = React.useId();
  return (
    <section data-testid="option-included" aria-labelledby={headingId} className="flex flex-col gap-1">
      <h3 id={headingId} className="m-0 min-w-0 break-words text-m3-title-medium">
        {t('guestPortal.includedTitle')}
      </h3>
      <ul className="m-0 flex list-none flex-col p-0">
        {groups.map((group) => {
          const part = group.choices[0]!;
          return (
            <li key={group.id} data-testid={`option-group-${group.id}`} data-included="true" data-required="true" className="flex min-h-12 items-center gap-2">
              <span
                data-testid={`option-included-${part.id}`}
                data-available={part.available ? 'true' : 'false'}
                className="flex min-w-0 flex-1 items-center gap-2"
              >
                <EntIcon name="check" size={20} className="shrink-0 text-on-surface-variant" />
                <PartLook choice={part} soldOut={!part.available} />
                <span className={`min-w-0 flex-1 break-words text-m3-body-large ${part.available ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                  {partLabel(resolveLocalizedText(part.name, locale), part.qty)}
                </span>
                {!part.available ? <SoldOutMark /> : null}
                {part.delta > 0 ? (
                  <span className="shrink-0 font-mono text-m3-body-large tabular-nums text-on-surface-variant" data-testid={`option-price-${part.id}`}>
                    {t('menu.options.choicePrice', { price: currency(part.delta) })}
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function GroupSection({ group, selected, onChange }: { group: ItemOptionGroup; selected: readonly string[]; onChange: (next: string[]) => void }) {
  const { t, locale, number } = useLocale();
  const headingId = React.useId();
  const name = resolveLocalizedText(group.name, locale);
  const required = groupIsRequired(group);
  const chosen = group.choices.filter((choice) => selected.includes(choice.id));
  const atLimit = chosen.length >= group.max;
  // A radio cannot be un-picked; an optional single group gets a Clear button instead of a hidden "tap again".
  const canClear = group.kind === 'single' && !required && chosen.length > 0;
  return (
    <section data-testid={`option-group-${group.id}`} data-required={required ? 'true' : 'false'} className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 id={headingId} className="m-0 min-w-0 break-words text-m3-title-medium">
          {name}
        </h3>
        <span
          className={`rounded-m3-sm px-2 py-0.5 text-m3-label-large ${required ? 'bg-secondary-container text-on-surface' : 'bg-surface-container-highest text-on-surface-variant'}`}
        >
          {required ? t('menu.options.required') : t('menu.options.optional')}
        </span>
        <p className="m-0 text-m3-body-medium text-on-surface-variant">{groupHint(group, t, number)}</p>
        {canClear ? (
          <EntButton
            variant="text"
            onClick={() => onChange(clearGroup(group, selected))}
            aria-label={t('guestPortal.clearChoiceLabel', { group: name })}
            data-testid={`option-clear-${group.id}`}
            sx={{ minHeight: px44, marginInlineStart: 'auto' }}
          >
            {t('guestPortal.clearChoice')}
          </EntButton>
        ) : null}
      </div>
      <div role={group.kind === 'single' ? 'radiogroup' : 'group'} aria-labelledby={headingId} className="flex flex-col">
        {group.choices.map((choice) => (
          <ChoiceRow
            key={choice.id}
            group={group}
            choice={choice}
            checked={selected.includes(choice.id)}
            atLimit={atLimit}
            onPick={() => onChange(pickChoice(group, selected, choice.id))}
          />
        ))}
      </div>
    </section>
  );
}

function SheetBody({
  item,
  titleId,
  initial,
  onDraft,
  onAdd,
  onClose,
}: {
  item: MenuItem;
  titleId: string;
  initial: () => string[];
  onDraft: (choiceIds: string[]) => void;
  onAdd: (item: MenuItem, choiceIds: string[]) => boolean;
  onClose: () => void;
}) {
  const { t, locale, currency } = useLocale();
  const [selected, setSelected] = React.useState<string[]>(initial);
  const name = resolveLocalizedText(item.name, locale);
  const resolved = resolveOptions(item, selected);
  const missing = missingGroups(item, selected);
  // A combo whose included part (or every choice of a required group) is sold out cannot be completed: say what, instead of "Still to choose".
  const blocked = canOrder(item) ? [] : blockedBy(item);
  const included = item.options.filter(isIncludedGroup);
  const asked = item.options.filter((group) => !isIncludedGroup(group));

  const change = (next: string[]) => {
    setSelected(next);
    onDraft(next);
  };

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-sticky flex items-start gap-2 bg-surface-container-low pb-3 pt-2">
        <h2 id={titleId} className="m-0 min-w-0 flex-1 break-words pt-2 text-m3-title-large">
          {t('menu.options.sheetTitle', { name })}
        </h2>
        <EntIconButton icon="close" label={t('menu.options.close')} onClick={onClose} data-testid="option-close" sx={{ width: px44, height: px44 }} />
      </header>

      <div className="flex flex-col gap-4 pb-4">
        {included.length > 0 ? <IncludedBlock groups={included} /> : null}
        {asked.map((group) => (
          <GroupSection key={group.id} group={group} selected={selected} onChange={change} />
        ))}
      </div>

      <footer className="sticky bottom-0 z-sticky mt-auto flex flex-col gap-2 border-t border-outline-variant bg-surface-container-low pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
        {blocked.length > 0 ? (
          <p className="m-0 break-words text-m3-body-medium text-on-surface-variant" aria-live="polite" data-testid="option-blocked">
            {t('guestPortal.blockedNote', { names: blocked.map((name) => resolveLocalizedText(name, locale)).join(', ') })}
          </p>
        ) : !resolved.ok && missing.length > 0 ? (
          <p className="m-0 text-m3-body-medium text-on-surface-variant" aria-live="polite" data-testid="option-missing">
            {t('guestPortal.stillToChoose', { groups: missing.map((group) => resolveLocalizedText(group.name, locale)).join(', ') })}
          </p>
        ) : null}
        <EntButton
          size="medium"
          fullWidth
          disabled={!resolved.ok || blocked.length > 0}
          onClick={() => onAdd(item, selected)}
          data-testid="option-add"
          sx={{ height: 'auto', minHeight: px56, whiteSpace: 'normal', textAlign: 'center' }}
        >
          {resolved.ok ? t('menu.options.addWithPrice', { price: currency(resolved.unit) }) : t('menu.add')}
        </EntButton>
      </footer>
    </div>
  );
}

/**
 * Where a guest chooses the size and extras of a dish before it goes in the order. A bottom sheet (the whole screen on a phone, where a long thali
 * needs the room): one section per option group with a Required or Optional note and what it asks for, a radio button per choice in a single group and
 * a checkbox per choice in a multi group, the "+₹20" of each choice, sold-out choices disabled and marked, the dish's defaults already chosen, and the
 * live total in the button, which stays disabled until every required group has its choice. What the guest picked is kept when the sheet is closed
 * by mistake (Escape, the scrim, the close button) and comes back when it is opened again for the same dish; it is cleared once the dish is added.
 *
 * A combo (docs/menu/combo-spec.md) is the same sheet over choices that stand for dishes of the menu: the dishes it always comes with are lines under an
 * "Included" heading (chosen already, nothing to press, the count after the name), the dishes to choose from are radio buttons or checkboxes with each dish's
 * name, small picture and veg mark, and a dish that is sold out is disabled and says so.
 *
 * `onAdd` returns whether the dish went into the order; the sheet leaves closing itself to the caller then.
 */
export function DishOptionsSheet({
  item,
  open,
  onClose,
  onAdd,
}: {
  item: MenuItem | null;
  open: boolean;
  onClose: () => void;
  onAdd: (item: MenuItem, choiceIds: string[]) => boolean;
}) {
  const titleId = React.useId();
  const compact = useWindowSizeClass() === 'compact';
  // One draft per dish, for as long as the menu page lives.
  const [drafts] = React.useState(() => new Map<string, string[]>());
  // The drawer and the dish stay mounted when the sheet closes (it slides away with its content), so the body would keep the last choices of its own state.
  // A new body for every opening starts from the draft (closed by mistake) or the dish's defaults (added), never from what was chosen before the Add.
  const [opening, setOpening] = React.useState(0);
  const [wasOpen, setWasOpen] = React.useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setOpening((n) => n + 1);
  }

  return (
    <Sheet
      open={open && item !== null}
      modal
      onClose={onClose}
      // The dialog semantics go on the sheet's surface, named by its title. The drawer stays mounted when closed (MUI keeps a temporary
      // SwipeableDrawer in the page), so they are only set while a dish is in it.
      slotProps={{ paper: item ? { role: 'dialog', 'aria-modal': true, 'aria-labelledby': titleId, 'data-testid': 'option-sheet' } : { 'data-testid': 'option-sheet' } }}
      sx={{
        // The "Resize" handle of the bottom sheet is a 32x4 control that does nothing (the sheet is dragged from anywhere): it would be a stray tab stop.
        '&& .MuiDrawer-paper > :first-of-type': { display: 'none' },
        // The scrolling part fills the sheet, so a short sheet on a phone (the whole screen) keeps its Add button at the bottom.
        '&& .MuiDrawer-paper > :nth-of-type(2)': { display: 'flex', flexDirection: 'column', flex: '1 1 auto' },
        // The sheet's own footer carries the bottom padding, so its hairline sits on the edge of the screen.
        '&& .MuiDrawer-paper': { paddingBlockEnd: 0, ...(compact ? { height: '100%', maxHeight: '100%', borderStartStartRadius: 0, borderStartEndRadius: 0 } : null) },
      }}
    >
      {item ? (
        <SheetBody
          key={`${item.id}:${opening}`}
          item={item}
          titleId={titleId}
          initial={() => startingChoices(item, drafts.get(item.id))}
          onDraft={(choiceIds) => drafts.set(item.id, choiceIds)}
          onAdd={(dish, choiceIds) => {
            const added = onAdd(dish, choiceIds);
            if (added) drafts.delete(dish.id);
            return added;
          }}
          onClose={onClose}
        />
      ) : null}
    </Sheet>
  );
}
