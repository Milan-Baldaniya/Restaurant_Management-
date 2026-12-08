'use client';

import * as React from 'react';
import Image from 'next/image';
import { EntCheckbox, EntIcon, EntIconButton, EntSwitch } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import type { Dietary, MenuItem } from '@/lib/services';
import { DietaryMarker } from '@/components/restaurant/DietaryMarker';
import { PriceCell } from './PriceCell';
import { comboParts, typedChoiceCount } from '@/lib/menu/combo-draft';
import { BADGE_KEY, px44 } from './catalog-utils';

/** Everything a row can ask for. One stable object, so a row only redraws when its own dish or selection changes. */
export interface RowHandlers {
  select: (id: string, checked: boolean) => void;
  toggle: (id: string, available: boolean) => void;
  savePrice: (item: MenuItem, price: number) => Promise<void>;
  edit: (item: MenuItem) => void;
  more: (item: MenuItem, anchor: HTMLElement) => void;
  move: (item: MenuItem, delta: -1 | 1) => void;
  announce: (message: string) => void;
}

const DIET_WORD: Record<Dietary, 'menu.vegShort' | 'menu.nonVegShort' | 'menu.eggShort'> = {
  veg: 'menu.vegShort',
  non_veg: 'menu.nonVegShort',
  egg: 'menu.eggShort',
};

const SPICE_WORD = ['adminCatalog.dish.spiceMild', 'adminCatalog.dish.spiceMedium', 'adminCatalog.dish.spiceHot', 'adminCatalog.dish.spiceExtra'] as const;

const SIZE_44 = { width: px44, height: px44 };

/** A checkbox with no visible words: its name comes from a label around it, so a screen reader says which dish. */
export function SelectBox({ label, checked, indeterminate, onChange, testId }: { label: string; checked: boolean; indeterminate?: boolean; onChange: (checked: boolean) => void; testId: string }) {
  return (
    <label className="inline-flex shrink-0 items-center justify-center" data-testid={testId}>
      <EntCheckbox checked={checked} indeterminate={indeterminate} onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.checked)} />
      <span className="sr-only">{label}</span>
    </label>
  );
}

function Thumb({ item, size }: { item: MenuItem; size: string }) {
  if (!item.imageUrl) {
    // No photo yet: a plain surface step with a dish glyph, so a row without a picture still has a shape to scan by.
    return (
      <div className={`grid shrink-0 place-items-center rounded-m3-md bg-surface-container-high text-on-surface-variant ${size}`} data-testid={`no-photo-${item.id}`}>
        <EntIcon name="restaurant" size={24} />
      </div>
    );
  }
  return (
    <div className={`relative shrink-0 overflow-hidden rounded-m3-md bg-surface-container-high ${size}`}>
      <Image src={item.imageUrl} alt="" fill sizes="64px" unoptimized className="object-cover" data-testid={`thumb-${item.id}`} />
    </div>
  );
}

/** The marker with its word, then the other facts about the dish, each an icon and a word (never colour alone). */
function Meta({ item }: { item: MenuItem }) {
  const { t, number } = useLocale();
  const spice = item.spiceLevel;
  // A dish saved before sizes and tags existed may not carry the fields.
  const badges = item.badges ?? [];
  // A combo's dishes are its parts, not options: the count here is only the sizes, extras and choices the guest picks from.
  const optionCount = typedChoiceCount(item.options ?? []);
  const parts = comboParts(item.options ?? []);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-m3-label-medium text-on-surface-variant">
      {item.dietary ? (
        <span className="inline-flex items-center gap-1 text-on-surface">
          <DietaryMarker type={item.dietary} size={18} />
          {t(DIET_WORD[item.dietary])}
        </span>
      ) : null}
      {item.isPopular ? (
        <span className="inline-flex items-center gap-1 rounded-m3-sm bg-tertiary-container px-2 py-0.5 text-on-tertiary-container">
          <EntIcon name="star" size={16} fill={1} />
          {t('adminCatalog.menu.popular')}
        </span>
      ) : null}
      {badges.map((badge) => (
        <span key={badge} className="inline-flex items-center rounded-m3-sm bg-secondary-container px-2 py-0.5 text-on-secondary-container" data-testid={`row-badge-${badge}`}>
          {t(BADGE_KEY[badge])}
        </span>
      ))}
      {parts > 0 ? (
        <span className="inline-flex items-center gap-1" data-testid="row-combo">
          <EntIcon name="takeout_dining" size={16} />
          {parts === 1 ? t('adminCatalog.row.comboOne') : t('adminCatalog.row.comboMany', { count: number(parts) })}
        </span>
      ) : null}
      {item.isListed === false ? (
        <span className="inline-flex items-center gap-1" data-testid="row-unlisted">
          <EntIcon name="visibility_off" size={16} />
          {t('adminCatalog.row.notListed')}
        </span>
      ) : null}
      {optionCount > 0 ? (
        <span className="inline-flex items-center gap-1" data-testid="row-options">
          <EntIcon name="tune" size={16} />
          {optionCount === 1 ? t('adminCatalog.row.optionsOne') : t('adminCatalog.row.optionsMany', { count: number(optionCount) })}
        </span>
      ) : null}
      {spice !== null && spice !== undefined ? (
        <span className="inline-flex items-center gap-1">
          <EntIcon name="local_fire_department" size={16} />
          {t(SPICE_WORD[spice])}
        </span>
      ) : null}
      {item.prepMinutes ? (
        <span className="inline-flex items-center gap-1">
          <EntIcon name="schedule" size={16} />
          {t('adminCatalog.row.prepMinutes', { minutes: number(item.prepMinutes) })}
        </span>
      ) : null}
    </div>
  );
}

/** The one-tap sold-out switch, with the state in an icon and a word beside it (a switch position alone is not enough at a glance). */
function Availability({ item, name, onToggle }: { item: MenuItem; name: string; onToggle: RowHandlers['toggle'] }) {
  const { t } = useLocale();
  return (
    <div className="flex items-center gap-2">
      <EntSwitch checked={item.isAvailable} aria-label={t('adminCatalog.menu.availableSwitch', { name })} onChange={(e: React.ChangeEvent<HTMLInputElement>) => onToggle(item.id, e.target.checked)} />
      <span className={`inline-flex items-center gap-1 text-m3-label-medium ${item.isAvailable ? 'text-on-surface-variant' : 'text-error'}`}>
        <EntIcon name={item.isAvailable ? 'check_circle' : 'block'} size={16} />
        {item.isAvailable ? t('adminCatalog.menu.statusAvailable') : t('adminCatalog.menu.statusSoldOut')}
      </span>
    </div>
  );
}

function Actions({ item, name, canUp, canDown, reorder, handlers }: { item: MenuItem; name: string; canUp: boolean; canDown: boolean; reorder: boolean; handlers: RowHandlers }) {
  const { t } = useLocale();
  return (
    <div className="flex items-center">
      <EntIconButton icon="edit" label={t('adminCatalog.menu.editLabel', { name })} onClick={() => handlers.edit(item)} sx={SIZE_44} data-testid={`edit-${item.id}`} />
      <EntIconButton icon="arrow_upward" label={t('adminCatalog.row.moveUp', { name })} disabled={!reorder || !canUp} onClick={() => handlers.move(item, -1)} sx={SIZE_44} data-testid={`up-${item.id}`} />
      <EntIconButton icon="arrow_downward" label={t('adminCatalog.row.moveDown', { name })} disabled={!reorder || !canDown} onClick={() => handlers.move(item, 1)} sx={SIZE_44} data-testid={`down-${item.id}`} />
      <EntIconButton
        icon="more_vert"
        label={t('adminCatalog.row.more', { name })}
        aria-haspopup="menu"
        onClick={(e: React.MouseEvent<HTMLButtonElement>) => handlers.more(item, e.currentTarget)}
        sx={SIZE_44}
        data-testid={`more-${item.id}`}
      />
    </div>
  );
}

export interface DishRowProps {
  item: MenuItem;
  layout: 'cards' | 'table';
  selected: boolean;
  canUp: boolean;
  canDown: boolean;
  /** Moving is on only on the plain menu: with a filter or a sort the arrows would move a dish to a place it is not shown. */
  reorder: boolean;
  handlers: RowHandlers;
}

/** One dish: a table row from 840px up, a card below. Memoised, so ticking one checkbox redraws one row, not five hundred. */
export const DishRow = React.memo(function DishRow({ item, layout, selected, canUp, canDown, reorder, handlers }: DishRowProps) {
  const { t, locale } = useLocale();
  const name = resolveLocalizedText(item.name, locale);
  const description = resolveLocalizedText(item.description, locale);
  const select = <SelectBox label={t('adminCatalog.row.selectDish', { name })} checked={selected} onChange={(checked) => handlers.select(item.id, checked)} testId={`select-${item.id}`} />;
  const price = <PriceCell item={item} name={name} onSave={handlers.savePrice} announce={handlers.announce} />;
  const availability = <Availability item={item} name={name} onToggle={handlers.toggle} />;
  const actions = <Actions item={item} name={name} canUp={canUp} canDown={canDown} reorder={reorder} handlers={handlers} />;

  if (layout === 'cards') {
    return (
      <li data-testid={`dish-row-${item.id}`} data-selected={selected || undefined} className={`flex flex-col gap-2 rounded-m3-lg border p-3 ${selected ? 'border-primary bg-secondary-container/40' : 'border-outline-variant bg-surface-container-low'}`}>
        <div className="flex items-start gap-1">
          {select}
          <Thumb item={item} size="h-14 w-14" />
          <div className="flex min-w-0 flex-1 flex-col gap-1 ps-1">
            <h3 className="m-0 break-words text-m3-title-small">{name}</h3>
            {description ? <p className="m-0 line-clamp-2 text-m3-body-small text-on-surface-variant">{description}</p> : null}
            <Meta item={item} />
          </div>
          <div className="shrink-0">{price}</div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          {availability}
          {actions}
        </div>
      </li>
    );
  }

  const cell = 'px-2 py-2 align-middle';
  return (
    <tr data-testid={`dish-row-${item.id}`} data-selected={selected || undefined} className={`border-t border-outline-variant ${selected ? 'bg-secondary-container/40' : ''}`}>
      <td className={`${cell} text-center`}>{select}</td>
      <th scope="row" className={`${cell} text-start font-normal`}>
        <div className="flex items-center gap-3">
          <Thumb item={item} size="h-12 w-12" />
          <div className="flex min-w-0 flex-col gap-1">
            <span className="break-words text-m3-title-small">{name}</span>
            {description ? <span className="line-clamp-1 text-m3-body-small text-on-surface-variant">{description}</span> : null}
            <Meta item={item} />
          </div>
        </div>
      </th>
      <td className={`${cell} text-end`}>{price}</td>
      <td className={cell}>{availability}</td>
      <td className={cell}>{actions}</td>
    </tr>
  );
});
