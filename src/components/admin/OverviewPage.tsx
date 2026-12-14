'use client';

import { useLocale } from '@/i18n';
import type { AdminOverview } from '@/lib/services/types';
import { useStaff } from '@/components/staff/StaffProvider';
import { AdminPage } from './AdminPage';
import { PageState } from './venue/PageState';
import { RecentOrders } from './venue/RecentOrders';
import { RevenueChart } from './venue/RevenueChart';
import { StatCard } from './venue/StatCard';
import { useResource, useVenue } from './venue/useVenue';

/** Orders and money for today, against yesterday: four numbers, one chart and the latest orders. */
export function OverviewPage() {
  const { t, currency, number } = useLocale();
  const { session, restaurant, admin } = useVenue();
  // The demo walks its orders along by their age, so it refreshes quickly; a real restaurant asks the database for exact figures, which
  // is worth doing every so often for a screen left open on the counter, not every few seconds.
  const { data, failed, reload } = useResource<AdminOverview>(() => admin.overview(restaurant), { pollMs: session.isDemo ? 5000 : 30000 });
  // The restaurant's own time zone: its "today" is the dashboard's, so the orders below are dated by it too. The demo keeps the browser's day.
  // The staff start-up already read it (STAFF_BOOT_CACHE); when it did not, or it may be out of date, the database is asked as always.
  const { knownTimezone } = useStaff();
  const known = knownTimezone();
  const fetched = useResource<string | null>(() => (known ? Promise.resolve(null) : admin.settings.get(restaurant).then((settings) => settings.timezone)), { live: false });
  const timeZone = session.isDemo ? undefined : (known ?? fetched.data ?? undefined);

  if (!data) {
    return (
      <AdminPage>
        <PageState failed={failed} onRetry={reload} />
      </AdminPage>
    );
  }

  // Totals and averages are read in whole rupees; an order's own total keeps its paise.
  const whole = (amount: number) => currency(Math.round(amount));
  const { today, yesterday } = data;
  const change = (now: number, before: number) => {
    if (before <= 0) return t('adminVenue.overview.noComparison');
    const pct = Math.round(((now - before) / before) * 100);
    const signed = `${pct > 0 ? '+' : pct < 0 ? '−' : ''}${number(Math.abs(pct))}%`;
    return t('adminVenue.overview.vsYesterday', { change: signed });
  };

  return (
    <AdminPage description={t('adminVenue.overview.description')}>
      <section aria-label={t('adminVenue.overview.statsLabel')}>
        <dl className="m-0 grid grid-cols-2 gap-3 m3-medium:gap-4 m3-expanded:grid-cols-4">
          <StatCard id="orders" label={t('adminVenue.overview.ordersToday')} value={number(today.orders)} note={change(today.orders, yesterday.orders)} />
          <StatCard id="revenue" label={t('adminVenue.overview.revenueToday')} value={whole(today.revenue)} note={change(today.revenue, yesterday.revenue)} />
          <StatCard id="average" label={t('adminVenue.overview.averageTicket')} value={whole(today.averageTicket)} note={change(today.averageTicket, yesterday.averageTicket)} />
          <StatCard id="active" label={t('adminVenue.overview.activeNow')} value={number(today.active)} note={t('adminVenue.overview.activeNote')} />
        </dl>
      </section>

      <RevenueChart week={data.week} />
      <RecentOrders orders={data.recent} todayKey={data.week[data.week.length - 1]?.date} timeZone={timeZone} />
    </AdminPage>
  );
}
