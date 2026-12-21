'use client';

import * as React from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { EntButton, useWindowSizeClass } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { platform } from '@/lib/platform/service';
import { changeOf, includesToday, readRange, type RangePreset } from '@/lib/platform/qr-scans';
import { AdminPage } from '@/components/admin/AdminPage';
import { PageState } from '@/components/admin/venue/PageState';
import { StatCard } from '@/components/admin/venue/StatCard';
import { BTN, Panel } from '../ui';
import { usePlatformData } from '../usePlatformData';
import { BarChart, type Bar } from './BarChart';
import { LivePanel } from './LivePanel';
import { RangeBar } from './RangeBar';
import { RankList, type RankRow } from './RankList';
import { ScanTable } from './ScanTable';
import { useLiveData } from './useLiveData';

const INTL = { en: 'en-IN-u-nu-latn', hi: 'hi-IN-u-nu-latn', gu: 'gu-IN-u-nu-latn' } as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** A range that reaches today changes as scans arrive: ask again every minute. A range in the past is asked once. */
const RANGE_REFRESH_MS = 60_000;

/**
 * The company's view of how often the customers' table QR codes are scanned: a live panel (today as a tally, the last half hour, the latest scans), then the chosen period as
 * numbers against the period before, scans per day, per month, busiest hours, by restaurant (or by table for one restaurant) and day by day with a CSV. The period and the
 * restaurant live in the address (?range=30d, ?range=custom&from=…&to=…, ?restaurant=…), so a view can be sent to someone.
 */
export function QrScansPage() {
  const { t, number, locale } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const size = useWindowSizeClass();
  const wide = size === 'expanded' || size === 'large' || size === 'xlarge';

  const range = React.useMemo(() => readRange({ range: params.get('range'), from: params.get('from'), to: params.get('to') }), [params]);
  const restaurantParam = params.get('restaurant');
  const restaurantId = restaurantParam && UUID.test(restaurantParam) ? restaurantParam : null;

  const setQuery = React.useCallback(
    (change: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(change)) {
        if (value === null) next.delete(key);
        else next.set(key, value);
      }
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  const onRange = (next: { preset: RangePreset; from?: string; to?: string }) =>
    setQuery(next.preset === '7d' ? { range: null, from: null, to: null } : next.preset === 'custom' ? { range: 'custom', from: next.from ?? range.from, to: next.to ?? range.to } : { range: next.preset, from: null, to: null });

  const { data: customers } = usePlatformData(() => platform.customers({ q: '', plan: '', status: '', limit: 200, offset: 0 }), 'qr-restaurants');
  const restaurants = React.useMemo(() => (customers?.customers ?? []).map((c) => ({ id: c.id, name: c.name })), [customers]);

  const refresh = includesToday(range) ? RANGE_REFRESH_MS : 0;
  const { data, error, reload } = useLiveData(() => platform.qrScans(range, restaurantId), `${range.from}|${range.to}|${restaurantId ?? ''}`, refresh);

  const dayLong = React.useMemo(() => new Intl.DateTimeFormat(INTL[locale], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }), [locale]);
  const dayShort = React.useMemo(() => new Intl.DateTimeFormat(INTL[locale], { day: 'numeric', timeZone: 'UTC' }), [locale]);
  const dayWithMonth = React.useMemo(() => new Intl.DateTimeFormat(INTL[locale], { day: 'numeric', month: 'short', timeZone: 'UTC' }), [locale]);
  const dayWeek = React.useMemo(() => new Intl.DateTimeFormat(INTL[locale], { weekday: 'short', day: 'numeric', timeZone: 'UTC' }), [locale]);
  const monthLong = React.useMemo(() => new Intl.DateTimeFormat(INTL[locale], { month: 'long', year: 'numeric', timeZone: 'UTC' }), [locale]);
  const monthShort = React.useMemo(() => new Intl.DateTimeFormat(INTL[locale], { month: 'short', timeZone: 'UTC' }), [locale]);
  const at = (date: string) => new Date(`${date}T00:00:00Z`);

  const controls = (
    <RangeBar
      range={range}
      restaurantId={restaurantId}
      restaurants={restaurants}
      onRange={onRange}
      onRestaurant={(id) => setQuery({ restaurant: id })}
    />
  );

  if (!data) {
    return (
      <AdminPage description={t('platform.qrScans.description')}>
        {controls}
        <PageState failed={error !== null} onRetry={reload} />
      </AdminPage>
    );
  }

  const { totals, previous } = data;
  const change = changeOf(totals.scans, previous.scans);
  const changeNote =
    change.percent === null ? t('platform.qrScans.stats.noCompare') : change.direction === 'same' ? t('platform.qrScans.stats.same') : t(change.direction === 'up' ? 'platform.qrScans.stats.up' : 'platform.qrScans.stats.down', { percent: number(Math.abs(change.percent)) });

  const days = data.daily.length;
  const dailyBars: Bar[] = data.daily.map((d, i) => {
    const date = at(d.date);
    const first = i === 0 || d.date.endsWith('-01');
    return {
      key: d.date,
      label: dayLong.format(date),
      short: days <= 10 ? dayWeek.format(date) : first ? dayWithMonth.format(date) : dayShort.format(date),
      value: d.scans,
      note: `${number(d.visitors)} ${t('platform.qrScans.table.visitors').toLowerCase()}`,
    };
  });
  const monthlyBars: Bar[] = data.monthly.map((m) => ({ key: m.month, label: monthLong.format(at(`${m.month}-01`)), short: monthShort.format(at(`${m.month}-01`)), value: m.scans }));
  const hourlyBars: Bar[] = data.hourly.map((h) => ({ key: String(h.hour), label: t('platform.qrScans.charts.hour', { hour: number(h.hour), next: number((h.hour + 1) % 24) }), short: number(h.hour), value: h.scans }));

  const chosen = restaurantId ? data.byRestaurant.find((r) => r.id === restaurantId) ?? restaurants.find((r) => r.id === restaurantId) : null;
  const rankRows: RankRow[] = restaurantId
    ? [...data.byTable]
        .sort((a, b) => b.scans - a.scans || a.table - b.table)
        .map((r) => ({ key: String(r.table), name: r.table === 0 ? t('platform.qrScans.live.parcel') : t('platform.qrScans.charts.table', { number: number(r.table) }), value: r.scans }))
    : data.byRestaurant.map((r) => ({
        key: r.slug,
        name: r.name,
        value: r.scans,
        note: t('platform.qrScans.charts.rowNote', { visitors: number(r.visitors), tables: number(r.tables) }),
        onPick: () => setQuery({ restaurant: r.id }),
      }));

  const chartHeight = size === 'compact' ? 200 : 240;
  const unit = t('platform.qrScans.charts.unit');
  const unitOne = t('platform.qrScans.charts.unitOne');
  const empty = t('platform.qrScans.charts.empty');

  const daily = (
    <Panel key="daily" title={t('platform.qrScans.charts.daily')} note={t('platform.qrScans.charts.dailyNote')} data-testid="qr-daily-panel">
      <BarChart bars={dailyBars} title={t('platform.qrScans.charts.daily')} unit={unit} unitOne={unitOne} height={chartHeight} testId="qr-daily" emptyText={empty} />
    </Panel>
  );
  const byWhom = (
    <Panel
      key="rank"
      title={restaurantId ? t('platform.qrScans.charts.byTable') : t('platform.qrScans.charts.byRestaurant')}
      note={restaurantId ? undefined : t('platform.qrScans.charts.byRestaurantNote')}
      data-testid="qr-rank-panel"
      actions={
        restaurantId ? (
          <EntButton variant="text" icon="close" onClick={() => setQuery({ restaurant: null })} sx={BTN} data-testid="qr-clear-restaurant">
            {t('platform.qrScans.charts.clear')}
          </EntButton>
        ) : undefined
      }
    >
      {restaurantId && chosen ? <p className="m-0 mb-2 text-m3-label-large text-on-surface-variant">{t('platform.qrScans.charts.only', { name: chosen.name })}</p> : null}
      <RankList rows={rankRows} unit={unit} unitOne={unitOne} emptyText={empty} testId="qr-rank" />
    </Panel>
  );
  const hourly = (
    <Panel key="hourly" title={t('platform.qrScans.charts.hourly')} note={t('platform.qrScans.charts.hourlyNote')} data-testid="qr-hourly-panel">
      <BarChart bars={hourlyBars} title={t('platform.qrScans.charts.hourly')} unit={unit} unitOne={unitOne} height={chartHeight} testId="qr-hourly" emptyText={empty} />
    </Panel>
  );
  const monthly = (
    <Panel key="monthly" title={t('platform.qrScans.charts.monthly')} note={t('platform.qrScans.charts.monthlyNote')} data-testid="qr-monthly-panel">
      <BarChart bars={monthlyBars} title={t('platform.qrScans.charts.monthly')} unit={unit} unitOne={unitOne} height={chartHeight} testId="qr-monthly" emptyText={empty} />
    </Panel>
  );
  const live = <LivePanel key="live" />;

  return (
    <AdminPage description={t('platform.qrScans.description')}>
      {controls}

      <section aria-label={t('platform.qrScans.stats.label')} data-testid="qr-stats">
        <dl className="m-0 grid grid-cols-2 gap-3 m3-medium:gap-4 m3-expanded:grid-cols-4">
          <StatCard id="scans" label={t('platform.qrScans.stats.scans')} value={number(totals.scans)} note={changeNote} />
          <StatCard id="visitors" label={t('platform.qrScans.stats.visitors')} value={number(totals.visitors)} note={t('platform.qrScans.stats.visitorsNote')} />
          <StatCard id="restaurants" label={t('platform.qrScans.stats.restaurants')} value={number(totals.activeRestaurants)} note={t('platform.qrScans.stats.restaurantsNote')} />
          <StatCard
            id="best"
            label={t('platform.qrScans.stats.bestDay')}
            value={totals.bestDay ? dayWithMonth.format(at(totals.bestDay.date)) : '–'}
            note={totals.bestDay ? `${number(totals.bestDay.scans)} ${totals.bestDay.scans === 1 ? t('platform.qrScans.charts.unitOne') : t('platform.qrScans.charts.unit')}` : t('platform.qrScans.stats.noBestDay')}
          />
        </dl>
      </section>

      {wide ? (
        <div className="grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] items-start gap-4">
          <div className="flex min-w-0 flex-col gap-4">
            {daily}
            {hourly}
            {monthly}
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            {live}
            {byWhom}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {live}
          {daily}
          {byWhom}
          {hourly}
          {monthly}
        </div>
      )}

      <ScanTable analysis={data} />
    </AdminPage>
  );
}
