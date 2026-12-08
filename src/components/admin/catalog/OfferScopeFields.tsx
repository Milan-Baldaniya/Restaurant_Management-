'use client';

import * as React from 'react';
import { EntButton, EntCheckbox, EntSegmentedButtons, EntTextField } from '@/design-system/ent';
import { resolveLocalizedText, useLocale, type MessageKey } from '@/i18n';
import { AppSelect } from '@/components/ui/AppSelect';
import { SCOPE_ITEMS_MAX } from '@/lib/services/offer-fields';
import type { MenuCategory } from '@/lib/services';
import { SEGMENTS_WRAP, px44 } from './catalog-utils';
import { categoryIsGone, hasGoneDishes, liveItemIds, type OfferDraft, type ScopeChoice } from './offer-form';

/** A long menu is searched, not scrolled: this many dishes are drawn at once. */
const MAX_ROWS = 100;

/**
 * What a buy X get Y offer counts: the whole menu, one category, or up to 50 chosen dishes (a searchable list with a tick per dish). A category or dish that has left
 * the menu is said so, because an offer that counts nothing gives nothing. `menu` is null while the menu is loading or could not be loaded: the whole-menu choice
 * still works then, and an offer that already counts a category or dishes keeps them.
 */
export function OfferScopeFields({
  draft,
  menu,
  menuFailed,
  problems,
  onChange,
}: {
  draft: OfferDraft;
  menu: MenuCategory[] | null;
  menuFailed: boolean;
  problems: { category?: MessageKey; items?: MessageKey };
  onChange: (patch: Partial<OfferDraft>) => void;
}) {
  const { t, locale, number } = useLocale();
  const pickable = menu !== null;
  const gone = categoryIsGone(draft.categoryId, menu);

  const categoryOptions = React.useMemo(() => {
    const options = (menu ?? []).map((category) => ({ value: category.id, label: resolveLocalizedText(category.name, locale) }));
    // A category the offer names that the menu no longer has stays on the field, marked, so it is seen and replaced rather than silently emptied. While the
    // menu is still loading nothing can be said about it yet: the field then holds the choice under a neutral name.
    if (draft.categoryId && !options.some((option) => option.value === draft.categoryId)) {
      options.push({ value: draft.categoryId, label: menu === null ? t('adminCatalog.offers.categoryLabel') : t('adminCatalog.offers.categoryGoneOption') });
    }
    return options;
  }, [menu, locale, draft.categoryId, t]);

  return (
    <div className="flex flex-col gap-3" data-testid="offer-scope-fields">
      <p className="m-0 text-m3-title-small">{t('adminCatalog.offers.scopeLabel')}</p>
      <EntSegmentedButtons
        label={t('adminCatalog.offers.scopeLabel')}
        value={draft.scope}
        onChange={(value: ScopeChoice) => onChange({ scope: value })}
        segments={[
          { value: 'all', label: t('adminCatalog.offers.scopeAll') },
          { value: 'category', label: t('adminCatalog.offers.scopeCategory'), disabled: !pickable && draft.scope !== 'category' },
          { value: 'items', label: t('adminCatalog.offers.scopeItems'), disabled: !pickable && draft.scope !== 'items' },
        ]}
        sx={SEGMENTS_WRAP}
        data-testid="offer-scope-choice"
      />
      {menuFailed ? <p className="m-0 text-m3-body-small text-on-surface-variant" data-testid="offer-menu-unavailable">{t('adminCatalog.offers.menuUnavailable')}</p> : null}

      {draft.scope === 'category' ? (
        <AppSelect
          id="offer-category"
          name="category"
          label={t('adminCatalog.offers.categoryLabel')}
          placeholder={t('adminCatalog.offers.categoryPlaceholder')}
          value={draft.categoryId}
          onChange={(value) => onChange({ categoryId: value })}
          options={categoryOptions.map((option) => (gone && option.value === draft.categoryId ? { ...option, disabled: true } : option))}
          error={!!problems.category}
          errorText={problems.category ? t(problems.category) : undefined}
          required
          fullWidth
          data-testid="offer-category"
        />
      ) : null}

      {draft.scope === 'items' ? <DishPicker draft={draft} menu={menu} error={problems.items} onChange={onChange} number={number} /> : null}
    </div>
  );
}

function DishPicker({ draft, menu, error, onChange, number }: { draft: OfferDraft; menu: MenuCategory[] | null; error?: MessageKey; onChange: (patch: Partial<OfferDraft>) => void; number: (n: number) => string }) {
  const { t, locale } = useLocale();
  const [query, setQuery] = React.useState('');
  const picked = React.useMemo(() => new Set(draft.itemIds), [draft.itemIds]);
  const chosen = liveItemIds(draft, menu).length;
  const full = chosen >= SCOPE_ITEMS_MAX;

  const rows = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    const groups = (menu ?? [])
      .map((category) => ({ category, items: category.items.filter((item) => !needle || Object.values(item.name).some((name) => (name ?? '').toLowerCase().includes(needle))) }))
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
  }, [menu, query]);

  const toggle = (id: string, on: boolean) => onChange({ itemIds: on ? [...new Set([...draft.itemIds, id])] : draft.itemIds.filter((existing) => existing !== id) });

  return (
    <div className="flex flex-col gap-3" data-testid="offer-items">
      <EntTextField
        id="offer-items-search"
        name="dish-search"
        type="search"
        label={t('adminCatalog.offers.itemsSearch')}
        value={query}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
        error={!!error}
        errorText={error ? t(error, { max: number(SCOPE_ITEMS_MAX) }) : undefined}
        slotProps={{ htmlInput: { autoComplete: 'off', spellCheck: false } }}
      />
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="m-0 text-m3-body-medium text-on-surface-variant" aria-live="polite" data-testid="offer-items-count">
          {chosen === 0 ? t('adminCatalog.offers.itemsNone') : t('adminCatalog.offers.itemsChosen', { count: number(chosen), max: number(SCOPE_ITEMS_MAX) })}
        </p>
        {draft.itemIds.length > 0 ? (
          <EntButton variant="text" onClick={() => onChange({ itemIds: [] })} sx={{ minHeight: px44 }} data-testid="offer-items-clear">
            {t('adminCatalog.offers.itemsClear')}
          </EntButton>
        ) : null}
      </div>
      {hasGoneDishes(draft, menu) ? (
        <p className="m-0 text-m3-body-small text-on-surface-variant" data-testid="offer-items-gone">
          {t('adminCatalog.offers.itemsGone')}
        </p>
      ) : null}

      {menu === null ? null : menu.every((category) => category.items.length === 0) ? (
        <p className="m-0 text-m3-body-medium" data-testid="offer-menu-empty">{t('adminCatalog.offers.menuEmpty')}</p>
      ) : rows.shown.length === 0 ? (
        <p className="m-0 text-m3-body-medium" data-testid="offer-items-nomatch">
          {t('adminCatalog.select.noMatches')}
        </p>
      ) : (
        <ul tabIndex={0} aria-label={t('adminCatalog.offers.scopeItems')} className="m-0 flex max-h-72 list-none flex-col gap-0 overflow-y-auto rounded-m3-md border border-outline-variant p-0" data-testid="offer-items-list">
          {rows.shown.map(({ category, items }) => (
            <li key={category.id} className="flex flex-col">
              <p className="m-0 bg-surface-container px-4 py-2 text-m3-label-large text-on-surface-variant">{resolveLocalizedText(category.name, locale)}</p>
              <ul className="m-0 flex list-none flex-col p-0 ps-2">
                {items.map((item) => (
                  <li key={item.id}>
                    <EntCheckbox
                      label={resolveLocalizedText(item.name, locale)}
                      checked={picked.has(item.id)}
                      disabled={full && !picked.has(item.id)}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => toggle(item.id, e.target.checked)}
                      data-testid={`offer-pick-${item.id}`}
                    />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {rows.total > rows.drawn ? (
        <p className="m-0 text-m3-body-small text-on-surface-variant" data-testid="offer-items-more">
          {t('adminCatalog.offers.itemsShowing', { shown: number(rows.drawn), total: number(rows.total) })}
        </p>
      ) : null}
    </div>
  );
}
