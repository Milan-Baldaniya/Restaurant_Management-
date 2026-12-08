'use client';

import * as React from 'react';
import { EntButton, EntCheckbox, EntTextField } from '@/design-system/ent';
import { resolveLocalizedText, useLocale, type MessageKey } from '@/i18n';
import { hasRequiredOptions, pickableDishes, type ComboMode } from '@/lib/menu/combo-draft';
import { isCombo } from '@/lib/menu/links';
import type { MenuCategory, MenuItem } from '@/lib/services';
import { DietaryMarker } from '@/components/restaurant/DietaryMarker';
import { CatalogDialog } from './CatalogDialog';
import { NewComboDishDialog } from './NewComboDishDialog';
import { WRAP_BUTTON, px44 } from './catalog-utils';

/** A long menu is searched, not scrolled: this many dishes are drawn at once. */
const MAX_ROWS = 100;

const TITLE: Record<ComboMode, MessageKey> = { included: 'adminCatalog.combo.pickTitleIncluded', choose: 'adminCatalog.combo.pickTitleChoose', optional: 'adminCatalog.combo.pickTitleOptional' };
const INTRO: Record<ComboMode, MessageKey> = { included: 'adminCatalog.combo.pickIntroIncluded', choose: 'adminCatalog.combo.pickIntroChoose', optional: 'adminCatalog.combo.pickIntroOptional' };

/**
 * Picks dishes FROM THE MENU for a combo: a searchable list grouped by category, each dish with its price, its marker and what the owner should know before using it
 * (sold out, not on the menu, its own required options are ignored). A dish is never typed, so a combo can never hold "burger" and "barger" as two things. The dish being
 * edited and the combos are not offered. A dish that is not on the menu yet is made right here ("Create a new dish"): it is saved as an ordinary solo dish and picked at once.
 * `disabledIds` are dishes this pick cannot take (already in the group or already included); `max` is how many more it can take.
 */
export function DishPickerDialog({
  open,
  mode,
  menu,
  selfId,
  disabledIds,
  min = 1,
  max,
  defaultCategoryId,
  autoTranslate,
  onClose,
  onConfirm,
  onCreateDish,
}: {
  open: boolean;
  mode: ComboMode;
  /** The whole menu as the owner screen holds it. */
  menu: MenuCategory[];
  /** The dish being edited ('' for a new one): it cannot be part of its own combo. */
  selfId: string;
  disabledIds: ReadonlySet<string>;
  /** The fewest dishes this pick may confirm: a new "choose one of" group needs 2, adding to a group that exists needs 1. */
  min?: number;
  max: number;
  /** The category a dish created here starts in. */
  defaultCategoryId: string;
  autoTranslate: boolean;
  onClose: () => void;
  /** The dishes picked, in the order they were picked. */
  onConfirm: (dishes: MenuItem[]) => void;
  /** Saves a new dish and resolves with it (the menu is refreshed). Without it the picker cannot create dishes. */
  onCreateDish?: (dish: MenuItem) => Promise<MenuItem>;
}) {
  const { t, locale, number, currency } = useLocale();
  const [query, setQuery] = React.useState('');
  const [picked, setPicked] = React.useState<string[]>([]);
  const [created, setCreated] = React.useState<MenuItem[]>([]);
  const [creating, setCreating] = React.useState(false);

  // A dish made here shows even if the refreshed menu has not reached this screen yet.
  const categories = React.useMemo(() => {
    const known = new Set(menu.flatMap((c) => c.items.map((i) => i.id)));
    const extra = created.filter((dish) => !known.has(dish.id));
    if (extra.length === 0) return menu;
    return menu.map((c) => {
      const mine = extra.filter((dish) => dish.categoryId === c.id);
      return mine.length > 0 ? { ...c, items: [...c.items, ...mine] } : c;
    });
  }, [menu, created]);
  const everyDish = React.useMemo(() => categories.flatMap((c) => c.items), [categories]);
  const offered = React.useMemo(() => new Set(pickableDishes(everyDish, selfId).map((d) => d.id)), [everyDish, selfId]);
  const hasCombos = everyDish.some((dish) => dish.id !== selfId && isCombo(dish));
  const full = picked.length >= max;

  const rows = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    const groups = categories
      .map((category) => ({ category, items: category.items.filter((item) => offered.has(item.id) && (!needle || Object.values(item.name).some((name) => (name ?? '').toLowerCase().includes(needle)))) }))
      .filter((group) => group.items.length > 0);
    const total = groups.reduce((sum, group) => sum + group.items.length, 0);
    let left = MAX_ROWS;
    const shown = groups
      .map((group) => {
        const items = group.items.slice(0, Math.max(0, left));
        left -= items.length;
        return { ...group, items };
      })
      .filter((group) => group.items.length > 0);
    return { shown, total, drawn: Math.min(total, MAX_ROWS) };
  }, [categories, offered, query]);

  const toggle = (id: string, on: boolean) => setPicked((prev) => (on ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((existing) => existing !== id)));
  const dishesText = (count: number) => (count === 1 ? t('adminCatalog.menu.dishOne') : t('adminCatalog.menu.dishMany', { count: number(count) }));
  const confirm = () => {
    const byId = new Map(everyDish.map((dish) => [dish.id, dish]));
    onConfirm(picked.flatMap((id) => (byId.has(id) ? [byId.get(id) as MenuItem] : [])));
  };

  return (
    <>
      <CatalogDialog
        open={open}
        title={t(TITLE[mode])}
        onClose={onClose}
        data-testid="combo-picker"
        actions={
          <>
            <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }} data-testid="combo-pick-cancel">
              {t('adminCatalog.shared.cancel')}
            </EntButton>
            <EntButton disabled={picked.length < min} onClick={confirm} sx={WRAP_BUTTON} data-testid="combo-pick-confirm">
              {picked.length === 0 ? t('adminCatalog.combo.pickConfirmNone') : t('adminCatalog.combo.pickConfirm', { dishes: dishesText(picked.length) })}
            </EntButton>
          </>
        }
      >
        <div className="flex flex-col gap-4 pt-2 text-on-surface">
          <p className="m-0 text-m3-body-medium text-on-surface-variant">{t(INTRO[mode])}</p>
          <EntTextField
            id="combo-pick-search"
            name="combo-dish-search"
            type="search"
            label={t('adminCatalog.combo.pickSearch')}
            value={query}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
            slotProps={{ htmlInput: { autoComplete: 'off', spellCheck: false } }}
          />
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="m-0 text-m3-body-medium text-on-surface-variant" aria-live="polite" data-testid="combo-pick-count">
              {picked.length === 0 ? t('adminCatalog.combo.pickNone') : t('adminCatalog.combo.pickCount', { count: number(picked.length) })}
            </p>
            {picked.length > 0 ? (
              <EntButton variant="text" onClick={() => setPicked([])} sx={{ minHeight: px44 }} data-testid="combo-pick-clear">
                {t('adminCatalog.offers.itemsClear')}
              </EntButton>
            ) : null}
          </div>
          {min > 1 && picked.length < min ? <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminCatalog.combo.pickNeedTwo')}</p> : null}
          {full ? <p className="m-0 text-m3-body-small text-on-surface-variant" data-testid="combo-pick-max">{t('adminCatalog.combo.pickMax', { max: number(max) })}</p> : null}

          {onCreateDish ? (
            <div className="flex flex-col items-start gap-1 rounded-m3-md border border-outline-variant bg-surface-container-low p-3">
              <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminCatalog.combo.pickCreateHint')}</p>
              <EntButton variant="tonal" icon="add" onClick={() => setCreating(true)} sx={WRAP_BUTTON} data-testid="combo-create-dish">
                {t('adminCatalog.combo.pickCreate')}
              </EntButton>
            </div>
          ) : null}

          {rows.shown.length === 0 ? (
            <p className="m-0 text-m3-body-large" data-testid="combo-pick-empty">
              {query.trim() ? t('adminCatalog.select.noMatches') : t('adminCatalog.combo.pickNoOthers')}
            </p>
          ) : (
            <ul aria-label={t('adminCatalog.combo.pickList')} className="m-0 flex list-none flex-col gap-0 overflow-hidden rounded-m3-md border border-outline-variant p-0" data-testid="combo-pick-list">
              {rows.shown.map(({ category, items }) => (
                <li key={category.id} className="flex flex-col">
                  <p className="m-0 bg-surface-container px-4 py-2 text-m3-label-large text-on-surface-variant">{resolveLocalizedText(category.name, locale)}</p>
                  <ul className="m-0 flex list-none flex-col p-0 ps-2">
                    {items.map((item) => {
                      const on = picked.includes(item.id);
                      const taken = disabledIds.has(item.id);
                      const off = taken || (!on && full);
                      const name = resolveLocalizedText(item.name, locale);
                      return (
                        <li key={item.id}>
                          <label className={`flex min-h-12 w-full items-center gap-1 rounded-m3-md py-1 pe-3 ${off ? 'cursor-default' : 'cursor-pointer'}`} data-testid={`combo-pick-${item.id}`}>
                            <EntCheckbox checked={on || taken} disabled={off} onChange={(e: React.ChangeEvent<HTMLInputElement>) => toggle(item.id, e.target.checked)} />
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                {item.dietary ? <DietaryMarker type={item.dietary} size={18} /> : null}
                                <span className="min-w-0 break-words text-m3-body-large">{name}</span>
                                <span className="text-m3-body-medium text-on-surface-variant">{currency(item.price)}</span>
                              </span>
                              <span className="flex flex-col text-m3-body-small text-on-surface-variant">
                                {taken ? <span>{t('adminCatalog.combo.pickAlready')}</span> : null}
                                {!item.isAvailable ? <span>{t('adminCatalog.combo.soldOut')}</span> : null}
                                {item.isListed === false ? <span>{t('adminCatalog.combo.notListed')}</span> : null}
                                {hasRequiredOptions(item) ? <span data-testid={`combo-pick-ignored-${item.id}`}>{t('adminCatalog.combo.optionsIgnored')}</span> : null}
                              </span>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ul>
          )}
          {rows.total > rows.drawn ? (
            <p className="m-0 text-m3-body-small text-on-surface-variant" data-testid="combo-pick-more">
              {t('adminCatalog.combo.pickShowing', { shown: number(rows.drawn), total: number(rows.total) })}
            </p>
          ) : null}
          {hasCombos ? <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminCatalog.combo.pickNoCombos')}</p> : null}
        </div>
      </CatalogDialog>

      {/* On top of the picker, which stays mounted underneath: what was picked and searched is still there when the new dish has been made. */}
      {creating && onCreateDish ? (
        <NewComboDishDialog
          open
          categories={menu}
          defaultCategoryId={defaultCategoryId}
          autoTranslate={autoTranslate}
          onClose={() => setCreating(false)}
          onCreate={async (dish) => {
            const saved = await onCreateDish(dish);
            setCreated((prev) => [...prev, saved]);
            setQuery('');
            setPicked((prev) => (prev.length >= max || prev.includes(saved.id) ? prev : [...prev, saved.id]));
            setCreating(false);
          }}
        />
      ) : null}
    </>
  );
}
