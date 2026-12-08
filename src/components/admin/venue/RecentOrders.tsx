'use client';

import { EntIcon, useWindowSizeClass } from '@/design-system/ent';
import { resolveLocalizedText, useLocale, type Locale } from '@/i18n';
import { lineOptionsText } from '@/lib/ordering/cart-lines';
import type { Order } from '@/lib/services/types';
import { nameWithOptions } from '../orders/orders-model';
import { StatusChip } from './StatusChip';

const INTL_TAG: Record<Locale, string> = { en: 'en-IN-u-nu-latn', hi: 'hi-IN-u-nu-latn', gu: 'gu-IN-u-nu-latn' };

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** "YYYY-MM-DD" of a moment in a time zone (the Canadian format is year-month-day), to compare with the dashboard's own day. */
const dayIn = (at: Date, timeZone: string) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);

/**
 * The latest orders: a table from the medium window size up, cards on a phone. Rows link nowhere, because there is no order page
 * to open; the list is for reading. With a time zone (a real restaurant's), "today" and the times are the restaurant's own, matching
 * the figures above; without one they are the browser's.
 */
export function RecentOrders({ orders, todayKey, timeZone }: { orders: Order[]; todayKey?: string; timeZone?: string }) {
  const { t, locale, currency, number, time, date } = useLocale();
  const compact = useWindowSizeClass() === 'compact';

  const tableLabel = (o: Order) => (o.table ? (o.table.isParcel ? t('ticket.parcel') : t('ticket.table', { n: o.table.number })) : t('adminVenue.overview.noTable'));
  const zoned = timeZone && todayKey;
  const clock = (at: Date) => (zoned ? new Intl.DateTimeFormat(INTL_TAG[locale], { hour: 'numeric', minute: '2-digit', timeZone }).format(at) : time(at));
  const day = (at: Date) => (zoned ? new Intl.DateTimeFormat(INTL_TAG[locale], { day: 'numeric', month: 'short', year: 'numeric', timeZone }).format(at) : date(at));
  const placed = (o: Order) => {
    const at = new Date(o.createdAt);
    const today = zoned ? dayIn(at, timeZone) === todayKey : sameDay(at, new Date());
    return today ? t('adminVenue.overview.todayAt', { time: clock(at) }) : `${day(at)}, ${clock(at)}`;
  };
  const items = (o: Order) => {
    // "Burger (Large, Extra cheese) × 2": the chosen options (and the parts of a combo) follow the dish.
    const named = o.lines.map((l) => `${nameWithOptions(resolveLocalizedText(l.name, locale), lineOptionsText(l.options, locale))}${l.quantity > 1 ? ` × ${number(l.quantity)}` : ''}`);
    return named.length > 2 ? `${named.slice(0, 2).join(', ')} ${t('adminVenue.overview.moreItems', { n: named.length - 2 })}` : named.join(', ');
  };

  return (
    <section aria-labelledby="recent-orders-title" className="flex flex-col gap-3" data-testid="recent-orders">
      <h2 id="recent-orders-title" className="m-0 text-m3-title-large">
        {t('adminVenue.overview.recentTitle')}
      </h2>

      {orders.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-m3-lg border border-outline-variant bg-surface-container-low px-4 py-12 text-center" data-testid="orders-empty">
          <EntIcon name="receipt_long" size={40} className="text-on-surface-variant" />
          <p className="m-0 text-m3-title-medium">{t('adminVenue.overview.empty')}</p>
          <p className="m-0 max-w-sm text-m3-body-medium text-on-surface-variant">{t('adminVenue.overview.emptyBody')}</p>
        </div>
      ) : compact ? (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {orders.map((o) => (
            <li key={o.id} data-testid={`order-${o.number}`} className="flex flex-col gap-2 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="m-0 text-m3-title-medium tabular-nums">
                  #{o.number} <span className="font-normal text-on-surface-variant">· {tableLabel(o)}</span>
                </p>
                <StatusChip status={o.status} />
              </div>
              <p className="m-0 text-m3-body-medium">{items(o)}</p>
              <div className="flex items-center justify-between gap-3 text-m3-body-medium text-on-surface-variant">
                <span>{placed(o)}</span>
                <span className="font-medium text-on-surface tabular-nums">{currency(o.totals.total)}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div
          role="region"
          tabIndex={0}
          aria-label={t('adminVenue.overview.recentCaption')}
          className="overflow-x-auto rounded-m3-lg border border-outline-variant bg-surface-container-low focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
        >
          <table className="w-full border-collapse text-start">
            <caption className="sr-only">{t('adminVenue.overview.recentCaption')}</caption>
            <thead>
              <tr className="border-b border-outline-variant text-m3-label-large text-on-surface-variant">
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('adminVenue.overview.colOrder')}</th>
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('adminVenue.overview.colTable')}</th>
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('adminVenue.overview.colTime')}</th>
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('adminVenue.overview.colItems')}</th>
                <th scope="col" className="px-4 py-3 text-end font-medium">{t('adminVenue.overview.colTotal')}</th>
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('adminVenue.overview.colStatus')}</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} data-testid={`order-${o.number}`} className="border-b border-outline-variant text-m3-body-medium last:border-b-0">
                  <td className="px-4 py-3 font-medium tabular-nums">#{o.number}</td>
                  <td className="px-4 py-3">{tableLabel(o)}</td>
                  <td className="px-4 py-3 text-on-surface-variant">{placed(o)}</td>
                  <td className="px-4 py-3">{items(o)}</td>
                  <td className="px-4 py-3 text-end tabular-nums">{currency(o.totals.total)}</td>
                  <td className="px-4 py-3">
                    <StatusChip status={o.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
