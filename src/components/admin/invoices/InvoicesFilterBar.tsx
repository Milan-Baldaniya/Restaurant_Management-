'use client';

import * as React from 'react';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { FilterDate, FilterSelect } from '../orders/FilterFields';
import { RANGE_PRESETS, STATUS_FILTERS, hasActiveFilters, type RangePreset, type StatusFilter, type UrlFilters } from './invoices-model';

const px44 = (theme: any) => theme.spacing(11);

const RANGE_LABEL = {
  today: 'adminInvoices.list.range.today',
  yesterday: 'adminInvoices.list.range.yesterday',
  '7d': 'adminInvoices.list.range.last7',
  '30d': 'adminInvoices.list.range.last30',
  fy: 'adminInvoices.list.range.fy',
  custom: 'adminInvoices.list.range.custom',
} as const;

/** The search box: a text field in the same frame as the selects beside it, with a clear button once there is something to clear. */
function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { t } = useLocale();
  const ref = React.useRef<HTMLInputElement>(null);
  return (
    <div className="relative rounded-t-m3-xs border-b border-on-surface-variant bg-surface-container-highest focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-primary">
      <label htmlFor="invoices-search" className="pointer-events-none absolute start-12 top-2 text-m3-body-small text-on-surface-variant">
        {t('adminInvoices.list.search')}
      </label>
      <EntIcon name="search" size={24} className="pointer-events-none absolute start-4 top-4 text-on-surface-variant" />
      <input
        ref={ref}
        id="invoices-search"
        type="search"
        inputMode="search"
        autoComplete="off"
        value={value}
        placeholder={t('adminInvoices.list.searchPlaceholder')}
        onChange={(e) => onChange(e.target.value)}
        maxLength={80}
        data-testid="invoices-search"
        // The browser's own clear control is replaced by ours, which is large enough to hit.
        className="h-14 w-full appearance-none border-0 bg-transparent pb-1.5 pe-14 ps-12 pt-6 text-m3-body-large text-on-surface outline-none placeholder:text-on-surface-variant [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          aria-label={t('adminInvoices.list.clearSearch')}
          data-testid="invoices-search-clear"
          onClick={() => {
            onChange('');
            ref.current?.focus();
          }}
          className="md-state-layer absolute end-1 top-1 flex h-11 w-11 items-center justify-center rounded-m3-full text-on-surface-variant"
        >
          <EntIcon name="close" size={24} />
        </button>
      ) : null}
    </div>
  );
}

export function InvoicesFilterBar({
  filters,
  searchText,
  onSearchText,
  onChange,
  onClear,
}: {
  filters: UrlFilters;
  searchText: string;
  onSearchText: (value: string) => void;
  onChange: (patch: Partial<UrlFilters>) => void;
  onClear: () => void;
}) {
  const { t } = useLocale();
  const custom = filters.range === 'custom';
  // A filter that is set while the search box still holds text the address has not caught up with counts as set.
  const anySet = hasActiveFilters(filters) || searchText.trim() !== '';

  return (
    <section aria-label={t('adminInvoices.list.filtersLabel')} className="flex flex-col gap-4 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4" data-testid="invoices-filters">
      <div className="grid grid-cols-2 gap-3 m3-medium:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="col-span-2 m3-medium:col-span-1">
          <SearchField value={searchText} onChange={onSearchText} />
        </div>
        <FilterSelect id="invoices-range" label={t('adminInvoices.list.range.label')} value={filters.range} onChange={(v) => onChange({ range: v as RangePreset })} data-testid="invoices-range">
          {RANGE_PRESETS.map((p) => (
            <option key={p} value={p}>
              {t(RANGE_LABEL[p])}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect
          id="invoices-status"
          label={t('adminInvoices.list.statusLabel')}
          value={filters.status ?? ''}
          onChange={(v) => onChange({ status: (v || null) as StatusFilter | null })}
          data-testid="invoices-status"
        >
          <option value="">{t('adminInvoices.list.anyStatus')}</option>
          {STATUS_FILTERS.map((s) => (
            <option key={s} value={s}>
              {t(`adminInvoices.status.${s}`)}
            </option>
          ))}
        </FilterSelect>
      </div>

      {custom ? (
        <div className="grid max-w-md grid-cols-2 gap-3" data-testid="invoices-custom-range">
          <FilterDate
            id="invoices-from"
            label={t('adminInvoices.list.range.from')}
            value={filters.from ?? ''}
            max={filters.to ?? undefined}
            onChange={(v) => onChange({ from: v || null })}
            data-testid="invoices-from"
          />
          <FilterDate
            id="invoices-to"
            label={t('adminInvoices.list.range.to')}
            value={filters.to ?? ''}
            min={filters.from ?? undefined}
            onChange={(v) => onChange({ to: v || null })}
            data-testid="invoices-to"
          />
        </div>
      ) : null}

      {anySet ? (
        <div className="flex justify-end">
          <EntButton variant="text" icon="filter_alt_off" onClick={onClear} sx={{ minHeight: px44 }} data-testid="invoices-clear">
            {t('adminInvoices.list.clear')}
          </EntButton>
        </div>
      ) : null}
    </section>
  );
}
