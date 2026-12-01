'use client';

import * as React from 'react';
import { EntChip, EntSegmentedButtons } from '@/design-system/ent';
import { resolveLocalizedText, useLocale, type MessageKey } from '@/i18n';
import type { MenuCategory } from '@/lib/services';
import { AppSelect } from '@/components/ui/AppSelect';
import { DIET_KEYS, type AvailabilityFilter, type DietKey, type MenuFilters, type SortKey } from './menu-view';
import { px44 } from './catalog-utils';

const DIET_LABEL: Record<DietKey, MessageKey> = {
  veg: 'menu.vegShort',
  non_veg: 'menu.nonVegShort',
  egg: 'menu.eggShort',
  none: 'adminCatalog.filters.dietNone',
};

const SORTS: { value: SortKey; label: MessageKey }[] = [
  { value: 'menu', label: 'adminCatalog.filters.sortMenu' },
  { value: 'name', label: 'adminCatalog.filters.sortName' },
  { value: 'price-asc', label: 'adminCatalog.filters.sortPriceAsc' },
  { value: 'price-desc', label: 'adminCatalog.filters.sortPriceDesc' },
];

const CHIP = { minHeight: px44, height: px44 };

/** The category, sort, dietary, availability and popular controls. Each change goes up as a patch; the page owns the filters. */
export function FilterPanel({ filters, categories, onChange, id }: { filters: MenuFilters; categories: MenuCategory[]; onChange: (patch: Partial<MenuFilters>) => void; id: string }) {
  const { t, locale, number } = useLocale();

  const toggleDiet = (key: DietKey) => onChange({ diet: filters.diet.includes(key) ? filters.diet.filter((d) => d !== key) : [...filters.diet, key] });

  return (
    <div id={id} role="group" aria-label={t('adminCatalog.filters.panel')} className="flex flex-col gap-4 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4" data-testid="filters-panel">
      <div className="grid gap-4 m3-medium:grid-cols-2">
        <AppSelect
          id="filter-category"
          label={t('adminCatalog.filters.category')}
          value={filters.cat}
          onChange={(cat) => onChange({ cat })}
          options={[
            { value: '', label: t('adminCatalog.filters.allCategories') },
            ...categories.map((c) => ({ value: c.id, label: `${resolveLocalizedText(c.name, locale)} (${number(c.items.length)})` })),
          ]}
          data-testid="filter-category"
        />
        <AppSelect
          id="filter-sort"
          label={t('adminCatalog.filters.sort')}
          value={filters.sort}
          onChange={(sort) => onChange({ sort: sort as SortKey })}
          options={SORTS.map((s) => ({ value: s.value, label: t(s.label) }))}
          data-testid="filter-sort"
        />
      </div>

      <div className="flex flex-col gap-2">
        <p className="m-0 text-m3-title-small" id="filter-diet-label">
          {t('adminCatalog.filters.dietary')}
        </p>
        <div role="group" aria-labelledby="filter-diet-label" className="flex flex-wrap gap-2">
          {DIET_KEYS.map((key) => (
            <EntChip key={key} type="filter" label={t(DIET_LABEL[key])} selected={filters.diet.includes(key)} onClick={() => toggleDiet(key)} sx={CHIP} data-testid={`filter-diet-${key}`} />
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="m-0 text-m3-title-small" id="filter-avail-label">
            {t('adminCatalog.filters.availability')}
          </p>
          <EntSegmentedButtons
            label={t('adminCatalog.filters.availability')}
            value={filters.avail}
            onChange={(avail: AvailabilityFilter) => onChange({ avail })}
            segments={[
              { value: 'all', label: t('adminCatalog.filters.availAll') },
              { value: 'available', label: t('adminCatalog.filters.availAvailable') },
              { value: 'soldout', label: t('adminCatalog.filters.availSoldOut') },
            ]}
            sx={{ height: 'auto', '& .MuiToggleButton-root.MuiToggleButton-root': { height: 'auto', minHeight: px44, minWidth: 0, whiteSpace: 'normal', lineHeight: 1.5 } }}
            data-testid="filter-avail"
          />
        </div>
        <EntChip type="filter" label={t('adminCatalog.filters.popularOnly')} selected={filters.popular} onClick={() => onChange({ popular: !filters.popular })} sx={CHIP} data-testid="filter-popular" />
      </div>
    </div>
  );
}
