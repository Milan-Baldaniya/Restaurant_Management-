'use client';

import * as React from 'react';
import Link from 'next/link';
import { EntButton, EntDialog, EntIcon, EntIconButton, useWindowSizeClass, type EntDialogProps } from '@/design-system/ent';
import { resolveLocalizedText, useLocale, type Locale } from '@/i18n';
import type { Order, RestaurantInfo } from '@/lib/services/types';
import { DietaryMarker } from '@/components/restaurant/DietaryMarker';
import { LineOptions } from '@/components/restaurant/LineOptions';
import { STATUS_ICON } from '@/components/restaurant/OrderStatusStepper';
import { StatusChip } from '@/components/admin/venue/StatusChip';
import { OrderInvoiceAction } from '@/components/admin/invoices/OrderInvoiceAction';
import { isOpenOrder } from './orders-model';
import { tableText } from './OrdersResults';
import type { ZoneFormat } from './time';

// EntDialog forwards `fullScreen` to MUI's Dialog, but its type declaration leaves it out.
const Dialog = EntDialog as React.ComponentType<EntDialogProps & { fullScreen?: boolean }>;

const px44 = (theme: any) => theme.spacing(11);
type T = ReturnType<typeof useLocale>['t'];

function duration(t: T, ms: number): string {
  if (ms < 60_000) return t('adminOrders.orders.detail.lessThanMinute');
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return t('adminOrders.orders.detail.minutes', { n: minutes });
  return t('adminOrders.orders.detail.hoursMinutes', { h: Math.floor(minutes / 60), m: minutes % 60 });
}

const SECTION_TITLE = 'm-0 text-m3-title-small text-on-surface-variant';

/** Placed, accepted and closed, with how long each step took. Open orders say where they are standing. */
function Timeline({ order, fmt }: { order: Order; fmt: ZoneFormat }) {
  const { t } = useLocale();
  const placed = Date.parse(order.createdAt);
  const accepted = order.acceptedAt ? Date.parse(order.acceptedAt) : null;
  const closed = order.closedAt ? Date.parse(order.closedAt) : null;
  const cancelled = order.status === 'cancelled';

  const rows: { key: string; icon: string; label: string; at: number; note: string | null }[] = [{ key: 'placed', icon: STATUS_ICON.pending, label: t('adminOrders.orders.detail.placed'), at: placed, note: null }];
  if (accepted !== null) {
    rows.push({ key: 'accepted', icon: STATUS_ICON.accepted, label: t('adminOrders.orders.detail.accepted'), at: accepted, note: t('adminOrders.orders.detail.after', { duration: duration(t, accepted - placed) }) });
  }
  if (closed !== null) {
    rows.push({
      key: 'closed',
      icon: cancelled ? STATUS_ICON.cancelled : STATUS_ICON.completed,
      label: cancelled ? t('adminOrders.orders.detail.cancelled') : t('adminOrders.orders.detail.served'),
      at: closed,
      note: accepted !== null ? t('adminOrders.orders.detail.afterAccepted', { duration: duration(t, closed - accepted) }) : t('adminOrders.orders.detail.after', { duration: duration(t, closed - placed) }),
    });
  }

  return (
    <section aria-labelledby="order-timeline" className="flex flex-col gap-3">
      <h3 id="order-timeline" className={SECTION_TITLE}>
        {t('adminOrders.orders.detail.timeline')}
      </h3>
      <ol className="m-0 flex list-none flex-col gap-3 p-0" data-testid="order-timeline">
        {rows.map((r) => (
          <li key={r.key} className="flex items-start gap-3" data-testid={`timeline-${r.key}`}>
            <EntIcon name={r.icon} size={20} className="mt-0.5 text-on-surface-variant" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-m3-body-large">{r.label}</span>
              {r.note ? <span className="text-m3-body-small text-on-surface-variant">{r.note}</span> : null}
            </span>
            <time dateTime={new Date(r.at).toISOString()} className="shrink-0 text-end text-m3-body-medium tabular-nums">
              {fmt.dateTime(r.at)}
            </time>
          </li>
        ))}
        {closed === null ? (
          <li className="flex items-start gap-3 text-on-surface-variant" data-testid="timeline-open">
            <EntIcon name="hourglass_top" size={20} className="mt-0.5" />
            <span className="text-m3-body-large">{accepted !== null ? t('adminOrders.orders.detail.stillOpen') : t('adminOrders.orders.detail.waiting')}</span>
          </li>
        ) : null}
      </ol>
      {closed !== null ? (
        <p className="m-0 text-m3-body-medium text-on-surface-variant" data-testid="timeline-total">
          {t('adminOrders.orders.detail.total', { duration: duration(t, closed - placed) })}
        </p>
      ) : null}
    </section>
  );
}

type Translate = ReturnType<typeof useLocale>['t'];

/** What the discount row is called: the offer's own title for an automatic offer (the guest never typed a code), the code for a typed one, else just "Discount". */
function discountLabel(order: Order, t: Translate, locale: Locale): string {
  if (order.offer?.auto) return t('adminOrders.orders.detail.discountAuto', { title: resolveLocalizedText(order.offer.title, locale) });
  return order.promoCode ? t('adminOrders.orders.detail.discountWith', { code: order.promoCode }) : t('cart.discount');
}

/** Subtotal, discount (with the code), GST at its rate and total. Figures are tabular and the discount is a word as well as a minus. */
function Totals({ order }: { order: Order }) {
  const { t, locale, currency, number } = useLocale();
  const { totals } = order;
  const row = 'flex items-baseline justify-between gap-4';
  return (
    <dl className="m-0 flex flex-col gap-2" data-testid="order-totals">
      <div className={row}>
        <dt className="text-m3-body-large text-on-surface-variant">{t('cart.subtotal')}</dt>
        <dd className="m-0 font-mono text-m3-body-large tabular-nums" data-testid="detail-subtotal">{currency(totals.subtotal)}</dd>
      </div>
      {totals.discount > 0 ? (
        <div className={row}>
          <dt className="text-m3-body-large text-on-surface-variant">{discountLabel(order, t, locale)}</dt>
          <dd className="m-0 font-mono text-m3-body-large tabular-nums text-success" data-testid="detail-discount">−{currency(totals.discount)}</dd>
        </div>
      ) : null}
      <div className={row}>
        <dt className="text-m3-body-large text-on-surface-variant">{t('cart.tax', { rate: number(totals.taxRateBps / 100) })}</dt>
        <dd className="m-0 font-mono text-m3-body-large tabular-nums" data-testid="detail-tax">{currency(totals.tax)}</dd>
      </div>
      <div className={`${row} mt-1 border-t border-outline-variant pt-3`}>
        <dt className="text-m3-title-medium font-medium">{t('cart.total')}</dt>
        <dd className="m-0 font-mono text-m3-title-large tabular-nums" data-testid="detail-total">{currency(totals.total)}</dd>
      </div>
    </dl>
  );
}

function Lines({ order }: { order: Order }) {
  const { t, locale, currency, number } = useLocale();
  return (
    <section aria-labelledby="order-items" className="flex flex-col gap-3">
      <h3 id="order-items" className={SECTION_TITLE}>
        {t('adminOrders.orders.detail.items')}
      </h3>
      <ul className="m-0 flex list-none flex-col gap-3 p-0" data-testid="order-lines">
        {order.lines.map((line, i) => (
          <li key={`${line.itemId}-${i}`} className="flex items-start gap-3" data-testid="order-line">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center">{line.dietary ? <DietaryMarker type={line.dietary} /> : null}</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="break-words text-m3-body-large">{resolveLocalizedText(line.name, locale)}</span>
              <LineOptions options={line.options} className="block break-words text-m3-body-medium text-on-surface-variant" />
              <span className="font-mono text-m3-body-small tabular-nums text-on-surface-variant">
                {number(line.quantity)} × {currency(line.price)}
              </span>
            </span>
            <span className="shrink-0 font-mono text-m3-body-large tabular-nums">{currency(line.price * line.quantity)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Facts({ order }: { order: Order }) {
  const { t, locale } = useLocale();
  const guest = order.guest;
  const none = <span className="text-on-surface-variant">—</span>;
  const rows: { key: string; label: string; value: React.ReactNode }[] = [
    { key: 'table', label: t('adminOrders.orders.detail.table'), value: tableText(t, order) },
    { key: 'guest-name', label: t('adminOrders.orders.detail.guestName'), value: guest?.name ? <span className="break-words">{guest.name}</span> : none },
    { key: 'guest-mobile', label: t('adminOrders.orders.detail.guestMobile'), value: guest?.mobile ? <span className="font-mono tabular-nums">{guest.mobile}</span> : none },
    {
      key: 'payment',
      label: t('adminOrders.orders.detail.payment'),
      value: (
        <span className="inline-flex items-center gap-2">
          <EntIcon name={order.paymentMethod === 'upi' ? 'qr_code_2' : 'payments'} size={18} className="text-on-surface-variant" />
          {order.paymentMethod === 'upi' ? t('adminOrders.orders.upi') : t('adminOrders.orders.cash')}
        </span>
      ),
    },
  ];
  if (order.offer?.auto) rows.push({ key: 'promo', label: t('adminOrders.orders.detail.offer'), value: <span>{resolveLocalizedText(order.offer.title, locale)}</span> });
  else if (order.promoCode) rows.push({ key: 'promo', label: t('adminOrders.orders.detail.promo'), value: <span className="font-mono">{order.promoCode}</span> });

  return (
    <section aria-labelledby="order-facts" className="flex flex-col gap-3">
      <h3 id="order-facts" className={SECTION_TITLE}>
        {t('adminOrders.orders.detail.details')}
      </h3>
      <dl className="m-0 grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-x-4 gap-y-2 text-m3-body-large" data-testid="order-facts">
        {rows.map((r) => (
          <React.Fragment key={r.key}>
            <dt className="text-on-surface-variant">{r.label}</dt>
            <dd className="m-0" data-testid={`fact-${r.key}`}>
              {r.value}
            </dd>
          </React.Fragment>
        ))}
      </dl>
    </section>
  );
}

/**
 * The receipt on paper. It is on the page only for the printer (`hidden` on screen), and it reuses the receipt's print rules in
 * src/styles/print.css (`.print-receipt`: only this prints, at receipt width, in system colours). So that it prints black on white
 * in the dark theme too, it carries no colour classes of its own.
 */
function PrintReceipt({ order, restaurant, fmt }: { order: Order; restaurant: RestaurantInfo; fmt: ZoneFormat }) {
  const { t, locale, number, currency } = useLocale();
  const at = Date.parse(order.createdAt);
  return (
    <div className="print-receipt hidden flex-col gap-4 print:flex" data-testid="receipt-print" aria-hidden="true">
      <header>
        <p className="m-0 text-m3-title-large">{restaurant.name}</p>
        <p className="m-0 text-m3-body-medium">
          {tableText(t, order)} · {t('order.number', { number: order.number })}
        </p>
        <p className="m-0 font-mono text-m3-body-medium tabular-nums">{fmt.dateTime(at)}</p>
        {order.guest?.name ? (
          <p className="m-0 text-m3-body-medium">
            {t('adminOrders.orders.detail.receiptGuest')}: {order.guest.name}
          </p>
        ) : null}
      </header>
      <ul className="m-0 flex list-none flex-col gap-2 border-y border-dashed border-current p-0 py-3">
        {order.lines.map((line, i) => (
          <li key={`${line.itemId}-${i}`} className="flex items-baseline gap-3 text-m3-body-large">
            <span className="min-w-0 flex-1">
              {resolveLocalizedText(line.name, locale)} <span className="font-mono tabular-nums">×{number(line.quantity)}</span>
              {/* No colour class: the receipt carries none of its own, so it prints black on white in every theme. */}
              <LineOptions options={line.options} className="block break-words text-m3-body-medium" />
            </span>
            <span className="font-mono tabular-nums">{currency(line.price * line.quantity)}</span>
          </li>
        ))}
      </ul>
      <dl className="m-0 flex flex-col gap-1 text-m3-body-large">
        <div className="flex justify-between gap-4">
          <dt>{t('cart.subtotal')}</dt>
          <dd className="m-0 font-mono tabular-nums">{currency(order.totals.subtotal)}</dd>
        </div>
        {order.totals.discount > 0 ? (
          <div className="flex justify-between gap-4">
            <dt>{discountLabel(order, t, locale)}</dt>
            <dd className="m-0 font-mono tabular-nums">−{currency(order.totals.discount)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-4">
          <dt>{t('cart.tax', { rate: number(order.totals.taxRateBps / 100) })}</dt>
          <dd className="m-0 font-mono tabular-nums">{currency(order.totals.tax)}</dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-current pt-2 text-m3-title-medium">
          <dt>{t('cart.total')}</dt>
          <dd className="m-0 font-mono tabular-nums">{currency(order.totals.total)}</dd>
        </div>
      </dl>
      <p className="m-0 text-m3-body-medium">
        {t('order.payment')}: {order.paymentMethod === 'upi' ? t('adminOrders.orders.upi') : t('adminOrders.orders.cash')}
      </p>
    </div>
  );
}

export interface OrderDetailProps {
  order: Order;
  /** Zero-based place among the loaded orders, and how many are loaded. */
  index: number;
  count: number;
  canPrevious: boolean;
  canNext: boolean;
  /** The next order is still being fetched (the last loaded one was open and more exist). */
  loadingNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onCopy: () => void;
  onClose: () => void;
  restaurant: RestaurantInfo;
  fmt: ZoneFormat;
}

/**
 * One order in full. A centred dialog on a tablet, the whole screen on a phone, and a sheet docked to the end of the window from
 * 840px up, so the list stays visible beside it. The arrows step through the orders the list has loaded.
 */
export function OrderDetail({ order, index, count, canPrevious, canNext, loadingNext, onPrevious, onNext, onCopy, onClose, restaurant, fmt }: OrderDetailProps) {
  const { t, number } = useLocale();
  const size = useWindowSizeClass();
  const compact = size === 'compact';
  const sheet = size === 'expanded' || size === 'large' || size === 'xlarge';
  const open = isOpenOrder(order);

  const sheetStyle = sheet
    ? {
        position: 'fixed',
        insetBlock: 0,
        insetInlineEnd: 0,
        margin: 0,
        width: (theme: any) => theme.spacing(120),
        height: '100%',
        maxHeight: '100%',
        borderRadius: 'var(--md-sys-shape-corner-extra-large) 0 0 var(--md-sys-shape-corner-extra-large)',
      }
    : undefined;

  return (
    <Dialog
      open
      onClose={onClose}
      fullScreen={compact}
      title={t('adminOrders.orders.detail.title', { number: order.number })}
      sx={sheetStyle}
      data-testid="order-dialog"
      actions={
        <div className="no-print flex flex-wrap justify-end gap-2">
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }} data-testid="order-close">
            {t('common.close')}
          </EntButton>
          {open ? (
            <EntButton variant="outlined" icon="skillet" sx={{ minHeight: px44 }} data-testid="order-open-kitchen" {...({ component: Link, href: '/kitchen' } as object)}>
              {t('adminOrders.orders.detail.openKitchen')}
            </EntButton>
          ) : null}
          <OrderInvoiceAction order={order} fmt={fmt} />
          <EntButton variant="tonal" icon="print" onClick={() => window.print()} sx={{ minHeight: px44 }} data-testid="order-print">
            {t('adminOrders.orders.detail.print')}
          </EntButton>
        </div>
      }
    >
      <div className="flex flex-col gap-5 text-start text-on-surface" data-testid="order-detail" data-order-number={order.number}>
        <div className="flex items-center justify-between gap-2">
          <EntIconButton icon="chevron_left" label={t('adminOrders.orders.detail.previous')} disabled={!canPrevious} onClick={onPrevious} sx={{ width: px44, height: px44 }} data-testid="order-previous" />
          <p className="m-0 text-m3-body-medium tabular-nums text-on-surface-variant" role="status" data-testid="order-position">
            {t('adminOrders.orders.detail.position', { index: number(index + 1), total: number(count) })}
          </p>
          <EntIconButton icon="chevron_right" label={t('adminOrders.orders.detail.next')} disabled={!canNext || loadingNext} onClick={onNext} sx={{ width: px44, height: px44 }} data-testid="order-next" />
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip status={order.status} />
            {order.onHold && open ? (
              <span className="inline-flex items-center gap-1 rounded-m3-sm bg-surface-container-highest px-2 py-1 text-m3-label-medium text-on-surface">
                <EntIcon name="pause_circle" size={18} />
                {t('adminOrders.orders.detail.onHold')}
              </span>
            ) : null}
          </div>
          <EntIconButton icon="content_copy" label={t('adminOrders.orders.detail.copy')} onClick={onCopy} sx={{ width: px44, height: px44 }} data-testid="order-copy" />
        </div>

        {open ? <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('adminOrders.orders.detail.openKitchenNote')}</p> : null}

        <Timeline order={order} fmt={fmt} />
        <Facts order={order} />
        <Lines order={order} />

        <section aria-labelledby="order-instructions" className="flex flex-col gap-2">
          <h3 id="order-instructions" className={SECTION_TITLE}>
            {t('adminOrders.orders.detail.instructions')}
          </h3>
          {order.instructions ? (
            <p className="m-0 flex items-start gap-2 text-m3-body-large">
              <EntIcon name="sticky_note_2" size={20} className="mt-0.5 text-on-surface-variant" />
              <span className="break-words" data-testid="order-instructions">
                {order.instructions}
              </span>
            </p>
          ) : (
            <p className="m-0 text-m3-body-large text-on-surface-variant" data-testid="order-instructions">
              {t('adminOrders.orders.detail.noInstructions')}
            </p>
          )}
        </section>

        <Totals order={order} />
        <PrintReceipt order={order} restaurant={restaurant} fmt={fmt} />
      </div>
    </Dialog>
  );
}
