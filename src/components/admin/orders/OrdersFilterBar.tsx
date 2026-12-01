'use client';

import * as React from 'react';
import { EntButton, EntChip, EntChipGroup, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { STATUS_ICON } from '@/components/restaurant/OrderStatusStepper';
import type { AdminTable, OrderStatus, PaymentMethod } from '@/lib/services/types';
import { FilterDate, FilterSelect } from './FilterFields';
import { RANGE_PRESETS, STATUSES, hasActiveFilters, type RangePreset, type UrlFilters } from './orders-model';

const px44 = (theme: any) => theme.spacing(11);

const RANGE_LABEL = {
  today: 'adminOrders.orders.range.today',
  yesterday: 'adminOrders.orders.range.yesterday',
  '7d': 'adminOrders.orders.range.last7',
  '30d': 'adminOrders.orders.range.last30',
  custom: 'adminOrders.orders.range.custom',
} as const;

/** The search box: a text field in the same frame as the selects beside it, with a clear button once there is something to clear. */
function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { t } = useLocale();
  const ref = React.useRef<HTMLInputElement>(null);
  return (
    <div className="relative rounded-t-m3-xs border-b border-on-surface-variant bg-surface-container-highest focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-primary">
      <label htmlFor="orders-search" className="pointer-events-none absolute start-12 top-2 text-m3-body-small text-on-surface-variant">
        {t('adminOrders.orders.search')}
      </label>
      <EntIcon name="search" size={24} className="pointer-events-none absolute start-4 top-4 text-on-surface-variant" />
      <input
        ref={ref}
        id="orders-search"
        type="search"
        inputMode="search"
        autoComplete="off"
        value={value}
        placeholder={t('adminOrders.orders.searchPlaceholder')}
        onChange={(e) => onChange(e.target.value)}
        maxLength={80}
        data-testid="orders-search"
        // The browser's own clear control is replaced by ours, which is large enough to hit.
        className="h-14 w-full appearance-none border-0 bg-transparent pb-1.5 pe-14 ps-12 pt-6 text-m3-body-large text-on-surface outline-none placeholder:text-on-surface-variant [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          aria-label={t('adminOrders.orders.clearSearch')}
          data-testid="orders-search-clear"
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

export function OrdersFilterBar({
  filters,
  searchText,
  onSearchText,
  onChange,
  onClear,
  tables,
}: {
  filters: UrlFilters;
  searchText: string;
  onSearchText: (value: string) => void;
  onChange: (patch: Partial<UrlFilters>) => void;
  onClear: () => void;
  tables: AdminTable[];
}) {
  const { t } = useLocale();
  const toggleStatus = (status: OrderStatus) => onChange({ status: filters.status.includes(status) ? filters.status.filter((s) => s !== status) : [...filters.status, status] });

  const custom = filters.range === 'custom';
  // A filter that is set while the search box still holds text the address has not caught up with counts as set.
  const anySet = hasActiveFilters(filters) || searchText.trim() !== '';

  return (
    <section aria-label={t('adminOrders.orders.filtersLabel')} className="flex flex-col gap-4 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4" data-testid="orders-filters">
      <div className="grid grid-cols-2 gap-3 m3-medium:grid-cols-3 m3-expanded:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <div className="col-span-2 m3-medium:col-span-3 m3-expanded:col-span-1">
          <SearchField value={searchText} onChange={onSearchText} />
        </div>
        <div className="col-span-2 m3-medium:col-span-1">
          <FilterSelect id="orders-range" label={t('adminOrders.orders.range.label')} value={filters.range} onChange={(v) => onChange({ range: v as RangePreset })} data-testid="orders-range">
            {RANGE_PRESETS.map((p) => (
              <option key={p} value={p}>
                {t(RANGE_LABEL[p])}
              </option>
            ))}
          </FilterSelect>
        </div>
        <FilterSelect
          id="orders-payment"
          label={t('adminOrders.orders.paymentLabel')}
          value={filters.payment ?? ''}
          onChange={(v) => onChange({ payment: (v || null) as PaymentMethod | null })}
          data-testid="orders-payment"
        >
          <option value="">{t('adminOrders.orders.anyPayment')}</option>
          <option value="cash">{t('adminOrders.orders.cash')}</option>
          <option value="upi">{t('adminOrders.orders.upi')}</option>
        </FilterSelect>
        <div>
          <FilterSelect
            id="orders-table"
            label={t('adminOrders.orders.tableLabel')}
            value={filters.table === null ? '' : String(filters.table)}
            onChange={(v) => onChange({ table: v === '' ? null : Number(v) })}
            data-testid="orders-table"
          >
            <option value="">{t('adminOrders.orders.anyTable')}</option>
            <option value="0">{t('ticket.parcel')}</option>
            {tables
              .filter((tb) => tb.number > 0)
              .map((tb) => (
                <option key={tb.number} value={tb.number}>
                  {t('ticket.table', { n: tb.number })}
                </option>
              ))}
            {/* A table in the address that is not in the list (a deleted one) still shows what is filtered. */}
            {filters.table !== null && filters.table > 0 && !tables.some((tb) => tb.number === filters.table) ? <option value={filters.table}>{t('ticket.table', { n: filters.table })}</option> : null}
          </FilterSelect>
        </div>
      </div>

      {custom ? (
        <div className="grid max-w-md grid-cols-2 gap-3" data-testid="orders-custom-range">
          <FilterDate
            id="orders-from"
            label={t('adminOrders.orders.range.from')}
            value={filters.from ?? ''}
            max={filters.to ?? undefined}
            onChange={(v) => onChange({ from: v || null })}
            data-testid="orders-from"
          />
          <FilterDate
            id="orders-to"
            label={t('adminOrders.orders.range.to')}
            value={filters.to ?? ''}
            min={filters.from ?? undefined}
            onChange={(v) => onChange({ to: v || null })}
            data-testid="orders-to"
          />
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <EntChipGroup label={t('adminOrders.orders.statusLabel')} data-testid="orders-status-chips">
          {STATUSES.map((s) => (
            <EntChip
              key={s}
              type="filter"
              label={t(`order.status.${s}`)}
              icon={STATUS_ICON[s]}
              selected={filters.status.includes(s)}
              onClick={() => toggleStatus(s)}
              data-testid={`filter-status-${s}`}
            />
          ))}
        </EntChipGroup>
        {anySet ? (
          <EntButton variant="text" icon="filter_alt_off" onClick={onClear} sx={{ minHeight: px44 }} data-testid="orders-clear">
            {t('adminOrders.orders.clear')}
          </EntButton>
        ) : null}
      </div>
    </section>
  );
}
