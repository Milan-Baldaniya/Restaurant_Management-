'use client';

import * as React from 'react';
import { EntButton, EntChip, EntChipGroup, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { AREAS, AREA_ICON, type Area, type Described } from './activity-sentences';
import type { ZoneFormat } from './time';

const px44 = (theme: any) => theme.spacing(11);

/** One change, ready to show: the sentence, who and when, and the raw record for the curious. */
export interface FeedItem {
  id: string;
  at: number;
  iso: string;
  /** The email of the person, or null when the log did not say. */
  actor: string | null;
  entity: string;
  action: string;
  described: Described;
  /** How many raw entries this line stands for (a run of reorders collapses into one). */
  count: number;
}

export interface FeedDay {
  key: string;
  label: string;
  items: FeedItem[];
}

function Details({ item }: { item: FeedItem }) {
  const { t } = useLocale();
  const { details } = item.described;
  const empty = <span className="text-on-surface-variant">{t('adminOrders.activity.empty')}</span>;
  if (details.rows.length === 0) return null;
  return (
    <details className="group" data-testid="activity-details">
      <summary
        className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-m3-label-large text-primary [&::-webkit-details-marker]:hidden"
        aria-label={t('adminOrders.activity.detailsFor')}
      >
        {t('adminOrders.activity.details')}
        <EntIcon name="keyboard_arrow_down" size={20} className="group-open:rotate-180" />
      </summary>
      <div className="overflow-x-auto rounded-m3-md border border-outline-variant">
        <table className="w-full border-collapse text-start text-m3-body-small">
          <thead>
            <tr className="border-b border-outline-variant text-on-surface-variant">
              <th scope="col" className="px-3 py-2 text-start font-medium">{t('adminOrders.activity.field')}</th>
              {details.mode === 'diff' ? (
                <>
                  <th scope="col" className="px-3 py-2 text-start font-medium">{t('adminOrders.activity.before')}</th>
                  <th scope="col" className="px-3 py-2 text-start font-medium">{t('adminOrders.activity.after')}</th>
                </>
              ) : (
                <th scope="col" className="px-3 py-2 text-start font-medium">{t('adminOrders.activity.value')}</th>
              )}
            </tr>
          </thead>
          <tbody>
            {details.mode === 'diff'
              ? details.rows.map((r) => (
                  <tr key={r.field} className="border-b border-outline-variant align-top last:border-b-0">
                    <th scope="row" className="px-3 py-2 text-start font-mono font-normal">{r.field}</th>
                    <td className="break-all px-3 py-2 font-mono">{r.before ?? empty}</td>
                    <td className="break-all px-3 py-2 font-mono">{r.after ?? empty}</td>
                  </tr>
                ))
              : details.rows.map((r) => (
                  <tr key={r.field} className="border-b border-outline-variant align-top last:border-b-0">
                    <th scope="row" className="px-3 py-2 text-start font-mono font-normal">{r.field}</th>
                    <td className="break-all px-3 py-2 font-mono">{r.value ?? empty}</td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function Entry({ item, fmt, now }: { item: FeedItem; fmt: ZoneFormat; now: number }) {
  const { t } = useLocale();
  const area = item.described.area;
  return (
    <li
      data-testid="activity-entry"
      data-area={area ?? 'other'}
      data-entity={item.entity}
      data-action={item.action}
      data-count={item.count}
      className="flex items-start gap-3 border-b border-outline-variant py-4 first:pt-0 last:border-b-0 last:pb-0"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-m3-full bg-secondary-container text-on-secondary-container">
        <EntIcon name={area ? AREA_ICON[area] : 'history'} size={20} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="m-0 break-words text-m3-body-large" data-testid="activity-text">
          {item.described.text}
        </p>
        <p className="m-0 flex flex-col text-m3-body-small text-on-surface-variant m3-medium:flex-row m3-medium:flex-wrap m3-medium:items-center m3-medium:gap-x-2">
          <span className="break-all" data-testid="activity-actor">
            {t('adminOrders.activity.by', { actor: item.actor ?? t('adminOrders.activity.someone') })}
          </span>
          <span aria-hidden="true" className="hidden m3-medium:inline">
            ·
          </span>
          <span>
            <time dateTime={item.iso} title={fmt.dateTime(item.at)}>
              {fmt.relative(item.at, now)}
            </time>
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">{fmt.dateTime(item.at)}</span>
          </span>
        </p>
        <Details item={item} />
      </div>
    </li>
  );
}

export function ActivityDays({ days, fmt, now }: { days: FeedDay[]; fmt: ZoneFormat; now: number }) {
  const { t } = useLocale();
  return (
    <div className="flex flex-col gap-6" data-testid="activity-days">
      {days.map((day, i) => (
        <section key={day.key} aria-labelledby={`activity-day-${i}`} className="flex flex-col gap-3" data-testid="activity-day" data-day={day.key}>
          <h2 id={`activity-day-${i}`} className="m-0 text-m3-title-medium" data-testid="activity-day-title">
            {day.label}
          </h2>
          <ul
            className="m-0 flex list-none flex-col rounded-m3-lg border border-outline-variant bg-surface-container-low p-4"
            aria-label={t('adminOrders.activity.listLabel', { day: day.label })}
          >
            {day.items.map((item) => (
              <Entry key={item.id} item={item} fmt={fmt} now={now} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Area chips: none picked shows everything. */
export function AreaFilter({ selected, onToggle }: { selected: Area[]; onToggle: (area: Area) => void }) {
  const { t } = useLocale();
  return (
    <EntChipGroup label={t('adminOrders.activity.areaLabel')} data-testid="activity-areas">
      {AREAS.map((a) => (
        <EntChip key={a} type="filter" label={t(`adminOrders.activity.area.${a}`)} icon={AREA_ICON[a]} selected={selected.includes(a)} onClick={() => onToggle(a)} data-testid={`filter-area-${a}`} />
      ))}
    </EntChipGroup>
  );
}

const BLOCK = 'rounded-m3-xs bg-surface-container-high';

export function ActivitySkeleton() {
  const { t } = useLocale();
  return (
    <div role="status" aria-live="polite" data-testid="activity-skeleton" className="flex flex-col gap-3">
      <span className="sr-only">{t('common.loading')}</span>
      <div className={`${BLOCK} h-6 w-32`} />
      <div className="flex flex-col gap-4 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-start gap-3">
            <div className="h-10 w-10 shrink-0 rounded-m3-full bg-surface-container-high" />
            <div className="flex flex-1 flex-col gap-2">
              <div className={`${BLOCK} h-4 w-4/5`} />
              <div className={`${BLOCK} h-3 w-1/2`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ActivityEmpty({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  const { t } = useLocale();
  return (
    <div className="flex flex-col items-center gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low px-4 py-12 text-center" data-testid="activity-empty">
      <EntIcon name="history" size={40} className="text-on-surface-variant" />
      <p className="m-0 text-m3-title-medium">{filtered ? t('adminOrders.activity.emptyFiltered') : t('adminOrders.activity.emptyTitle')}</p>
      <p className="m-0 max-w-sm text-m3-body-medium text-on-surface-variant">{filtered ? t('adminOrders.activity.emptyFilteredBody') : t('adminOrders.activity.emptyBody')}</p>
      {filtered ? (
        <EntButton variant="tonal" icon="filter_alt_off" onClick={onClear} sx={{ minHeight: px44 }} data-testid="activity-empty-clear">
          {t('adminOrders.activity.clear')}
        </EntButton>
      ) : null}
    </div>
  );
}

export function ActivityError({ onRetry }: { onRetry: () => void }) {
  const { t } = useLocale();
  return (
    <div role="alert" data-testid="activity-error" className="flex flex-col items-start gap-3 rounded-m3-lg bg-error-container p-6 text-on-error-container">
      <div className="flex items-center gap-3">
        <EntIcon name="error" size={24} />
        <h2 className="m-0 text-m3-title-medium">{t('adminOrders.activity.errorTitle')}</h2>
      </div>
      <p className="m-0 text-m3-body-medium">{t('adminOrders.activity.errorBody')}</p>
      <EntButton variant="tonal" icon="refresh" onClick={onRetry} sx={{ minHeight: px44 }} data-testid="activity-retry">
        {t('common.retry')}
      </EntButton>
    </div>
  );
}
