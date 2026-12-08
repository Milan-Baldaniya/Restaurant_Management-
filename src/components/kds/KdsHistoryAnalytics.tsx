'use client';

import * as React from 'react';
import { EntButton, EntIcon, useWindowSizeClass } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { lineOptionsText } from '@/lib/ordering/cart-lines';
import type { Order } from '@/lib/services/types';
import { nameWithOptions } from '@/components/admin/orders/orders-model';
import { STATUS_TONE, tableLabelOf } from '@/components/restaurant/OrderSlip';
import { STATUS_ICON } from '@/components/restaurant/OrderStatusStepper';
import { buildCsv, csvTimestamp, downloadCsv, todayFigures } from './kds-history';

const PAGE_SIZE = 10;
const px = (steps: number) => (theme: any) => theme.spacing(steps);
const BUTTON_SX = { height: 'auto', minHeight: px(11), whiteSpace: 'normal', textAlign: 'center' } as const;

interface Props {
  /** Every closed order the service sent: today's figures and the top dishes come from these, whatever is searched. */
  history: Order[];
  /** The closed orders that match the search: the list, its count and the CSV all use these. */
  shown: Order[];
  query: string;
  onOpen: (order: Order) => void;
}

function Tile({ label, value, note, testId }: { label: string; value: string; note?: string; testId: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-m3-lg bg-surface-container-low p-4">
      <dt className="text-m3-label-large text-on-surface-variant">{label}</dt>
      <dd className="m-0 break-words text-m3-headline-small tabular-nums" data-testid={testId}>
        {value}
      </dd>
      {note ? <dd className="m-0 text-m3-body-small text-on-surface-variant">{note}</dd> : null}
    </div>
  );
}

function ClosedStatus({ status }: { status: Order['status'] }) {
  const { t } = useLocale();
  return (
    <span className={`inline-flex items-center gap-1 rounded-m3-sm px-2 py-1 text-m3-label-large font-medium ${STATUS_TONE[status]}`} data-status={status}>
      <EntIcon name={STATUS_ICON[status]} size={20} />
      {t(`kds.status.${status}`)}
    </span>
  );
}

/**
 * The History view: today's figures, the dishes people ordered most, and every closed order in pages of ten. The count
 * label is worked out from the slice that is drawn, so it can never disagree with the rows. Average prep time is accepted
 * to closed, which the services record now (the legacy page read a column that does not exist and always showed a dash).
 */
export function KdsHistoryAnalytics({ history, shown, query, onOpen }: Props) {
  const { t, locale, number, currency, time, date } = useLocale();
  const sizeClass = useWindowSizeClass();
  const [page, setPage] = React.useState(0);

  const figures = React.useMemo(() => todayFigures(history, Date.now()), [history]);
  const topMax = figures.top[0]?.quantity ?? 1;

  React.useEffect(() => setPage(0), [query]);

  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const start = current * PAGE_SIZE;
  const rows = shown.slice(start, start + PAGE_SIZE);
  const total = shown.length;
  const label = total === 0 ? (query.trim() ? t('kds.history.noMatch') : t('kds.history.none')) : t('kds.history.showing', { from: number(start + 1), to: number(start + rows.length), total: number(total) });

  // "Burger (Large, Extra cheese) ×2": the chosen options follow the dish, so two lines of one dish are told apart. A combo's parts are its options:
  // "Burger combo (Aloo burger, Chips, Roti x2) ×1".
  const lineName = (l: Order['lines'][number]) => nameWithOptions(resolveLocalizedText(l.name, locale), lineOptionsText(l.options, locale));
  const items = (order: Order) => order.lines.map((l) => `${lineName(l)} ×${number(l.quantity)}`).join(', ');

  // "11 am – 12 pm": the whole hour needs no minutes.
  const hourLabel = (hour: number) => time(new Date(2000, 0, 1, hour)).replace(':00', '');
  const peak = figures.peakHour === null ? null : `${hourLabel(figures.peakHour)} – ${hourLabel(figures.peakHour + 1)}`;

  const exportCsv = () => {
    const header = (['number', 'table', 'placed', 'closed', 'status', 'items', 'total'] as const).map((k) => t(`kds.csv.${k}`));
    const body = shown.map((o) => [
      o.number,
      tableLabelOf(t, o),
      csvTimestamp(o.createdAt),
      csvTimestamp(o.closedAt),
      t(`kds.status.${o.status}`),
      o.lines.map((l) => `${lineName(l)} ×${l.quantity}`).join('; '),
      o.totals.total.toFixed(2),
    ]);
    downloadCsv(`kitchen-orders-${csvTimestamp(new Date().toISOString()).slice(0, 10)}.csv`, buildCsv(header, body));
  };

  const openLabel = (o: Order) => t('kds.action.forOrder', { action: t('kds.action.details'), table: tableLabelOf(t, o), number: o.number });

  return (
    <div className="flex flex-col gap-8" data-testid="kds-history">
      <section aria-labelledby="kds-today-title" className="flex flex-col gap-3">
        <h2 id="kds-today-title" className="m-0 text-m3-title-large">
          {t('kds.history.today')}
        </h2>
        <dl className="m-0 grid grid-cols-2 gap-3 m3-large:grid-cols-4">
          <Tile label={t('kds.history.served')} value={number(figures.count)} testId="kpi-served" />
          <Tile label={t('kds.history.revenue')} value={currency(figures.revenue)} testId="kpi-revenue" />
          <Tile
            label={t('kds.history.avgPrep')}
            value={figures.averagePrepMinutes === null ? '—' : t('kds.history.minutes', { n: number(figures.averagePrepMinutes) })}
            note={figures.averagePrepMinutes === null ? t('kds.history.noData') : t('kds.history.avgPrepNote')}
            testId="kpi-prep"
          />
          <Tile label={t('kds.history.peak')} value={peak ?? '—'} note={peak ? undefined : t('kds.history.noData')} testId="kpi-peak" />
        </dl>
      </section>

      <section aria-labelledby="kds-top-title" className="flex max-w-2xl flex-col gap-3" data-testid="top-dishes">
        <h2 id="kds-top-title" className="m-0 text-m3-title-large">
          {t('kds.history.topDishes')}
        </h2>
        {figures.top.length > 0 ? (
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {figures.top.map((dish, index) => (
              <li key={dish.key} className="flex flex-col gap-1" data-testid="top-dish">
                <div className="flex items-baseline gap-3">
                  <span className="w-6 font-mono text-m3-body-large tabular-nums text-on-surface-variant">{number(index + 1)}</span>
                  <span className="min-w-0 flex-1 break-words text-m3-body-large">{resolveLocalizedText(dish.name, locale)}</span>
                  <span className="text-m3-body-large tabular-nums">{t('kds.history.sold', { n: number(dish.quantity) })}</span>
                </div>
                {/* A dish counts the units inside combos too, so this says how many of the total they were (nothing is said for a dish never in a combo). */}
                {dish.inCombos > 0 ? (
                  <p className="m-0 ml-9 break-words text-m3-body-small text-on-surface-variant" data-testid="top-dish-combos">
                    {t('kds.history.inCombos', { n: number(dish.inCombos) })}
                  </p>
                ) : null}
                <div aria-hidden="true" className="ml-9 h-1 rounded-m3-full bg-surface-container-highest">
                  <div className="h-1 rounded-m3-full bg-on-surface-variant" style={{ width: `${Math.max(4, Math.round((dish.quantity / topMax) * 100))}%` }} />
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="m-0 text-m3-body-large text-on-surface-variant">{t('kds.history.noTop')}</p>
        )}
      </section>

      <section aria-labelledby="kds-closed-title" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="kds-closed-title" className="m-0 text-m3-title-large">
            {t('kds.history.closed')}
          </h2>
          <EntButton variant="tonal" icon="download" onClick={exportCsv} disabled={total === 0} data-testid="history-csv" sx={BUTTON_SX}>
            {t('kds.history.exportCsv')}
          </EntButton>
        </div>

        {rows.length > 0 && sizeClass !== 'compact' ? (
          <table className="w-full border-collapse text-left text-m3-body-medium" data-testid="history-list">
            <caption className="sr-only">{t('kds.history.closed')}</caption>
            <thead>
              <tr className="border-b border-outline-variant text-m3-label-large text-on-surface-variant">
                {(['order', 'table', 'placed', 'closedAt', 'status', 'items'] as const).map((k) => (
                  <th key={k} scope="col" className="px-3 py-3 font-medium">
                    {t(`kds.history.col.${k}`)}
                  </th>
                ))}
                <th scope="col" className="px-3 py-3 text-right font-medium">
                  {t('kds.history.col.total')}
                </th>
                <th scope="col" className="px-3 py-3">
                  <span className="sr-only">{t('kds.history.col.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((order) => (
                <tr key={order.id} className="border-b border-outline-variant align-top" data-testid="history-row" data-status={order.status}>
                  <th scope="row" className="px-3 py-3 font-mono text-m3-title-small font-medium tabular-nums">
                    #{order.number}
                  </th>
                  <td className="px-3 py-3">{tableLabelOf(t, order)}</td>
                  <td className="px-3 py-3 tabular-nums">
                    {time(order.createdAt)}
                    <span className="block text-m3-body-small text-on-surface-variant">{date(order.createdAt)}</span>
                  </td>
                  <td className="px-3 py-3 tabular-nums">
                    {order.closedAt ? time(order.closedAt) : '—'}
                    {order.closedAt ? <span className="block text-m3-body-small text-on-surface-variant">{date(order.closedAt)}</span> : null}
                  </td>
                  <td className="px-3 py-3">
                    <ClosedStatus status={order.status} />
                  </td>
                  <td className="px-3 py-3">
                    <span className="line-clamp-3 break-words">{items(order)}</span>
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums">{currency(order.totals.total)}</td>
                  <td className="px-3 py-1 text-right">
                    <EntButton variant="text" onClick={() => onOpen(order)} aria-label={openLabel(order)} data-testid="history-open" sx={BUTTON_SX}>
                      {t('kds.action.details')}
                    </EntButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}

        {rows.length > 0 && sizeClass === 'compact' ? (
          <ul className="m-0 flex list-none flex-col gap-3 p-0" data-testid="history-list">
            {rows.map((order) => (
              <li key={order.id} className="flex flex-col gap-2 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4" data-testid="history-row" data-status={order.status}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="m-0 text-m3-title-medium">
                    {tableLabelOf(t, order)} · <span className="font-mono tabular-nums">#{order.number}</span>
                  </p>
                  <ClosedStatus status={order.status} />
                </div>
                <p className="m-0 line-clamp-3 break-words text-m3-body-medium text-on-surface-variant">{items(order)}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-m3-body-medium text-on-surface-variant">
                  <span className="tabular-nums">
                    {date(order.createdAt)} · {time(order.createdAt)}
                    {order.closedAt ? ` → ${time(order.closedAt)}` : ''}
                  </span>
                  <span className="font-mono text-m3-title-medium tabular-nums text-on-surface">{currency(order.totals.total)}</span>
                </div>
                <div>
                  <EntButton variant="outlined" onClick={() => onOpen(order)} aria-label={openLabel(order)} data-testid="history-open" sx={BUTTON_SX}>
                    {t('kds.action.details')}
                  </EntButton>
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        <nav aria-label={t('kds.history.pagination')} className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <EntButton variant="outlined" icon="chevron_left" disabled={current === 0} onClick={() => setPage(current - 1)} data-testid="history-prev" sx={BUTTON_SX}>
            {t('kds.history.previous')}
          </EntButton>
          <p className="m-0 text-m3-body-large text-on-surface-variant" data-testid="history-showing" role="status">
            {label}
          </p>
          <EntButton variant="outlined" trailingIcon="chevron_right" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} data-testid="history-next" sx={BUTTON_SX}>
            {t('kds.history.next')}
          </EntButton>
        </nav>
      </section>
    </div>
  );
}
