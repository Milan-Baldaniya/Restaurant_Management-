'use client';

import * as React from 'react';
import { EntButton, EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { lineOptionsText } from '@/lib/ordering/cart-lines';
import type { Order } from '@/lib/services/types';
import { StatusChip } from '@/components/admin/venue/StatusChip';
import { itemsSummary } from './orders-model';
import type { ZoneFormat } from './time';

const px44 = (theme: any) => theme.spacing(11);
const PAYMENT_ICON = { cash: 'payments', upi: 'qr_code_2' } as const;

type T = ReturnType<typeof useLocale>['t'];

export const tableText = (t: T, order: Pick<Order, 'table'>) => (!order.table ? t('adminOrders.orders.noTable') : order.table.isParcel ? t('ticket.parcel') : t('ticket.table', { n: order.table.number }));

/** The order number as the kitchen and the guest read it: monospaced, so a column of them lines up. */
const OrderNumber = ({ number }: { number: string }) => <span className="font-mono tabular-nums">#{number}</span>;

function Items({ order, max }: { order: Order; max: number }) {
  const { t, locale } = useLocale();
  const { shown, more } = itemsSummary(order, (l) => resolveLocalizedText(l.name, locale), max, (l) => lineOptionsText(l.options, locale));
  return (
    <span className="line-clamp-3 break-words">
      {shown}
      {more > 0 ? <span className="text-on-surface-variant"> {t('adminOrders.orders.moreItems', { n: more })}</span> : null}
    </span>
  );
}

/** When an order was placed: how long ago, and the exact time underneath, so neither a hover nor a tap is needed to read it. */
function Placed({ order, fmt, now }: { order: Order; fmt: ZoneFormat; now: number }) {
  const at = Date.parse(order.createdAt);
  return (
    <time dateTime={order.createdAt} title={fmt.dateTime(at)} className="flex flex-col">
      <span>{fmt.relative(at, now)}</span>
      <span className="text-m3-body-small text-on-surface-variant">{fmt.dateTime(at)}</span>
    </time>
  );
}

function Guest({ order }: { order: Order }) {
  const { t } = useLocale();
  const guest = order.guest;
  if (!guest || (!guest.name && !guest.mobile)) {
    return (
      <>
        <span aria-hidden="true" className="text-on-surface-variant">
          —
        </span>
        <span className="sr-only">{t('adminOrders.orders.noGuest')}</span>
      </>
    );
  }
  return (
    <span className="flex flex-col">
      {guest.name ? <span className="break-words">{guest.name}</span> : null}
      {guest.mobile ? <span className="font-mono text-m3-body-small tabular-nums text-on-surface-variant">{guest.mobile}</span> : null}
    </span>
  );
}

function Payment({ order }: { order: Order }) {
  const { t } = useLocale();
  return (
    <span className="inline-flex items-center gap-2">
      <EntIcon name={PAYMENT_ICON[order.paymentMethod]} size={18} className="text-on-surface-variant" />
      {order.paymentMethod === 'upi' ? t('adminOrders.orders.upi') : t('adminOrders.orders.cash')}
    </span>
  );
}

const HEAD = 'px-3 py-3 text-start text-m3-label-large font-medium text-on-surface-variant';

const Row = React.memo(function Row({ order, fmt, now, onOpen }: { order: Order; fmt: ZoneFormat; now: number; onOpen: (order: Order) => void }) {
  const { t, currency } = useLocale();
  return (
    <tr
      data-testid={`order-row-${order.number}`}
      data-status={order.status}
      // The number's button is the keyboard and screen-reader way in; a click anywhere on the row is the same thing for a mouse.
      onClick={() => {
        if (!window.getSelection()?.toString()) onOpen(order);
      }}
      className="cursor-pointer border-b border-outline-variant align-top text-m3-body-medium hover:bg-surface-container focus-within:bg-surface-container last:border-b-0"
    >
      <td className="px-3 py-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(order);
          }}
          aria-label={t('adminOrders.orders.open', { number: order.number })}
          data-testid={`open-order-${order.number}`}
          className="-mx-2 -my-2 min-h-11 rounded-m3-sm px-2 text-start text-m3-title-small text-primary underline-offset-4 hover:underline"
        >
          <OrderNumber number={order.number} />
        </button>
      </td>
      <td className="px-3 py-3">
        <Placed order={order} fmt={fmt} now={now} />
      </td>
      <td className="px-3 py-3">{tableText(t, order)}</td>
      <td className="px-3 py-3">
        <Guest order={order} />
      </td>
      <td className="max-w-64 px-3 py-3">
        <Items order={order} max={2} />
      </td>
      <td className="px-3 py-3">
        <Payment order={order} />
      </td>
      <td className="px-3 py-3">
        <StatusChip status={order.status} />
      </td>
      <td className="px-3 py-3 text-end font-medium tabular-nums">{currency(order.totals.total)}</td>
    </tr>
  );
});

/** The wide layout: a table, one row per order. */
export function OrdersTable({ orders, fmt, now, onOpen }: { orders: Order[]; fmt: ZoneFormat; now: number; onOpen: (order: Order) => void }) {
  const { t } = useLocale();
  return (
    <div
      role="region"
      tabIndex={0}
      aria-label={t('adminOrders.orders.listCaption')}
      className="overflow-x-auto rounded-m3-lg border border-outline-variant bg-surface-container-low focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
    >
      <table className="w-full border-collapse text-start" data-testid="orders-table-view">
        <caption className="sr-only">{t('adminOrders.orders.listCaption')}</caption>
        <thead>
          <tr className="border-b border-outline-variant">
            <th scope="col" className={HEAD}>{t('adminOrders.orders.colOrder')}</th>
            <th scope="col" className={HEAD}>{t('adminOrders.orders.colPlaced')}</th>
            <th scope="col" className={HEAD}>{t('adminOrders.orders.colTable')}</th>
            <th scope="col" className={HEAD}>{t('adminOrders.orders.colGuest')}</th>
            <th scope="col" className={HEAD}>{t('adminOrders.orders.colItems')}</th>
            <th scope="col" className={HEAD}>{t('adminOrders.orders.colPayment')}</th>
            <th scope="col" className={HEAD}>{t('adminOrders.orders.colStatus')}</th>
            <th scope="col" className={`${HEAD} text-end`}>{t('adminOrders.orders.colTotal')}</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <Row key={o.id} order={o} fmt={fmt} now={now} onOpen={onOpen} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

const Card = React.memo(function Card({ order, fmt, now, onOpen }: { order: Order; fmt: ZoneFormat; now: number; onOpen: (order: Order) => void }) {
  const { t, currency } = useLocale();
  const table = tableText(t, order);
  return (
    // Off-screen cards are not laid out until they scroll near, which keeps a long list of them cheap.
    <li className="[contain-intrinsic-size:auto_9rem] [content-visibility:auto]" data-testid={`order-card-${order.number}`} data-status={order.status}>
      <button
        type="button"
        onClick={() => onOpen(order)}
        aria-label={t('adminOrders.orders.openCard', { number: order.number, table, status: t(`order.status.${order.status}`), total: currency(order.totals.total) })}
        data-testid={`open-order-${order.number}`}
        className="md-state-layer flex min-h-11 w-full flex-col gap-2 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 text-start"
      >
        <span className="flex items-start justify-between gap-3">
          <span className="text-m3-title-medium">
            <OrderNumber number={order.number} /> <span className="font-normal text-on-surface-variant">· {table}</span>
          </span>
          <StatusChip status={order.status} />
        </span>
        <span className="text-m3-body-medium">
          <Items order={order} max={2} />
        </span>
        {order.guest?.name || order.guest?.mobile ? (
          <span className="break-words text-m3-body-medium text-on-surface-variant">
            {order.guest.name}
            {order.guest.name && order.guest.mobile ? ' · ' : null}
            {order.guest.mobile ? <span className="font-mono tabular-nums">{order.guest.mobile}</span> : null}
          </span>
        ) : null}
        <span className="flex items-end justify-between gap-3 text-m3-body-medium">
          <span className="min-w-0 text-on-surface-variant">
            <Placed order={order} fmt={fmt} now={now} />
          </span>
          <span className="flex shrink-0 flex-col items-end gap-1">
            <span className="text-m3-title-medium tabular-nums">{currency(order.totals.total)}</span>
            <span className="text-m3-body-small text-on-surface-variant">
              <Payment order={order} />
            </span>
          </span>
        </span>
      </button>
    </li>
  );
});

/** The narrow layout: one card per order, the whole card opens it. */
export function OrdersCards({ orders, fmt, now, onOpen }: { orders: Order[]; fmt: ZoneFormat; now: number; onOpen: (order: Order) => void }) {
  const { t } = useLocale();
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0" aria-label={t('adminOrders.orders.listCaption')} data-testid="orders-card-view">
      {orders.map((o) => (
        <Card key={o.id} order={o} fmt={fmt} now={now} onOpen={onOpen} />
      ))}
    </ul>
  );
}

const BLOCK = 'rounded-m3-xs bg-surface-container-high';

/** Placeholders the shape of the real thing while the first answer is on its way. */
export function OrdersSkeleton({ wide }: { wide: boolean }) {
  const { t } = useLocale();
  const rows = Array.from({ length: wide ? 8 : 5 }, (_, i) => i);
  return (
    <div role="status" aria-live="polite" data-testid="orders-skeleton" className="flex flex-col gap-3">
      <span className="sr-only">{t('adminOrders.orders.loadingOrders')}</span>
      {wide ? (
        <div className="overflow-hidden rounded-m3-lg border border-outline-variant bg-surface-container-low">
          {rows.map((i) => (
            <div key={i} className="flex items-center gap-4 border-b border-outline-variant px-3 py-4 last:border-b-0">
              <div className={`${BLOCK} h-4 w-16`} />
              <div className={`${BLOCK} h-4 w-28`} />
              <div className={`${BLOCK} h-4 w-16`} />
              <div className={`${BLOCK} h-4 w-32`} />
              <div className={`${BLOCK} h-4 flex-1`} />
              <div className={`${BLOCK} h-6 w-20`} />
              <div className={`${BLOCK} h-4 w-16`} />
            </div>
          ))}
        </div>
      ) : (
        rows.map((i) => (
          <div key={i} className="flex flex-col gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4">
            <div className="flex justify-between gap-3">
              <div className={`${BLOCK} h-5 w-28`} />
              <div className={`${BLOCK} h-6 w-20`} />
            </div>
            <div className={`${BLOCK} h-4 w-4/5`} />
            <div className="flex justify-between gap-3">
              <div className={`${BLOCK} h-4 w-32`} />
              <div className={`${BLOCK} h-4 w-16`} />
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export function OrdersEmpty({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  const { t } = useLocale();
  return (
    <div className="flex flex-col items-center gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low px-4 py-12 text-center" data-testid="orders-empty">
      <EntIcon name="receipt_long" size={40} className="text-on-surface-variant" />
      <p className="m-0 text-m3-title-medium">{filtered ? t('adminOrders.orders.emptyFiltered') : t('adminOrders.orders.emptyNone')}</p>
      <p className="m-0 max-w-sm text-m3-body-medium text-on-surface-variant">{filtered ? t('adminOrders.orders.emptyFilteredBody') : t('adminOrders.orders.emptyNoneBody')}</p>
      {filtered ? (
        <EntButton variant="tonal" icon="filter_alt_off" onClick={onClear} sx={{ minHeight: px44 }} data-testid="orders-empty-clear">
          {t('adminOrders.orders.clear')}
        </EntButton>
      ) : null}
    </div>
  );
}

export function OrdersError({ onRetry }: { onRetry: () => void }) {
  const { t } = useLocale();
  return (
    <div role="alert" data-testid="orders-error" className="flex flex-col items-start gap-3 rounded-m3-lg bg-error-container p-6 text-on-error-container">
      <div className="flex items-center gap-3">
        <EntIcon name="error" size={24} />
        <h2 className="m-0 text-m3-title-medium">{t('adminOrders.orders.errorTitle')}</h2>
      </div>
      <p className="m-0 text-m3-body-medium">{t('adminOrders.orders.errorBody')}</p>
      <EntButton variant="tonal" icon="refresh" onClick={onRetry} sx={{ minHeight: px44 }} data-testid="orders-retry">
        {t('common.retry')}
      </EntButton>
    </div>
  );
}
