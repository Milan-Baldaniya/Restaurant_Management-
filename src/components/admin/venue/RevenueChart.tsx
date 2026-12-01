'use client';

import { useWindowSizeClass } from '@/design-system/ent';
import { useLocale, type Locale } from '@/i18n';
import type { DailyRevenue } from '@/lib/services/types';

const INTL_TAG: Record<Locale, string> = { en: 'en-IN-u-nu-latn', hi: 'hi-IN-u-nu-latn', gu: 'gu-IN-u-nu-latn' };

/** "YYYY-MM-DD" as a local date, so the weekday is the one the restaurant is living through. */
const parseDay = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/**
 * Revenue for the last seven days as bars: today in the accent, earlier days in one neutral step, muted labels and figures.
 * The drawing is hidden from assistive technology; a visually hidden table below carries the same data (day, revenue, orders).
 */
export function RevenueChart({ week }: { week: DailyRevenue[] }) {
  const { t, locale, currency, number } = useLocale();
  const compact = useWindowSizeClass() === 'compact';
  const weekday = new Intl.DateTimeFormat(INTL_TAG[locale], { weekday: 'short' });
  const longDay = new Intl.DateTimeFormat(INTL_TAG[locale], { weekday: 'long', day: 'numeric', month: 'short' });

  const total = week.reduce((sum, d) => sum + d.revenue, 0);
  const peak = Math.max(...week.map((d) => d.revenue));
  const todayKey = week[week.length - 1]?.date;
  // A phone has no room for the currency symbol on seven bars; the total in the heading carries it.
  const whole = (v: number) => currency(Math.round(v));
  const figure = (v: number) => (compact ? number(Math.round(v)) : whole(v));

  return (
    // Focusable so a keyboard user can reach the chart and read its table; the page has no other control to land on.
    <section
      tabIndex={0}
      aria-labelledby="revenue-chart-title"
      className="rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary m3-medium:p-6"
      data-testid="revenue-chart"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="revenue-chart-title" className="m-0 text-m3-title-large">
          {t('adminVenue.overview.chartTitle')}
        </h2>
        <p className="m-0 text-m3-body-medium text-on-surface-variant tabular-nums">{t('adminVenue.overview.chartTotal', { amount: whole(total) })}</p>
      </div>

      <table className="sr-only">
        <caption>{t('adminVenue.overview.chartCaption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('adminVenue.overview.colDay')}</th>
            <th scope="col">{t('adminVenue.overview.colRevenue')}</th>
            <th scope="col">{t('adminVenue.overview.colOrders')}</th>
          </tr>
        </thead>
        <tbody>
          {week.map((d) => (
            <tr key={d.date}>
              <th scope="row">{longDay.format(parseDay(d.date))}</th>
              <td>{whole(d.revenue)}</td>
              <td>{number(d.orders)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {peak === 0 ? (
        <p className="m-0 py-16 text-center text-m3-body-large text-on-surface-variant">{t('adminVenue.overview.chartEmpty')}</p>
      ) : (
        <div aria-hidden="true" className="mt-4">
          <div className="relative h-56 pt-6 m3-medium:h-72">
            <div className="pointer-events-none absolute inset-x-0 bottom-0 top-6 flex flex-col justify-between">
              <span className="border-t border-outline-variant" />
              <span className="border-t border-outline-variant" />
              <span className="border-t border-outline-variant" />
            </div>
            <ol className="relative m-0 grid h-full list-none grid-cols-7 gap-2 p-0 m3-medium:gap-4">
              {week.map((d) => {
                const isToday = d.date === todayKey;
                const height = d.revenue === 0 ? 0 : Math.max(2, (d.revenue / peak) * 100);
                return (
                  <li key={d.date} className="flex h-full justify-center" data-testid={`bar-${d.date}`} data-today={isToday}>
                    <div className={`relative w-full max-w-14 self-end rounded-t-m3-sm ${isToday ? 'bg-primary' : 'bg-outline-variant'}`} style={{ height: `${height}%` }}>
                      <span
                        className={`absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-m3-label-small tabular-nums ${isToday ? 'font-medium text-on-surface' : 'text-on-surface-variant'}`}
                      >
                        {figure(d.revenue)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
          <ol className="m-0 mt-2 grid list-none grid-cols-7 gap-2 p-0 m3-medium:gap-4">
            {week.map((d) => (
              <li key={d.date} className={`text-center text-m3-label-medium ${d.date === todayKey ? 'font-medium text-on-surface' : 'text-on-surface-variant'}`}>
                {d.date === todayKey ? t('adminVenue.overview.chartToday') : weekday.format(parseDay(d.date))}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
