'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { EntButton, EntCheckbox, EntDialog, EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import type { Order } from '@/lib/services/types';
import { DietaryMarker } from '@/components/restaurant/DietaryMarker';
import { LineOptions } from '@/components/restaurant/LineOptions';
import { tableLabelOf } from '@/components/restaurant/OrderSlip';
import { STATUS_ICON } from '@/components/restaurant/OrderStatusStepper';
import { PriceBreakdown } from '@/components/restaurant/PriceBreakdown';
import { AGE_STYLE, NEXT_STEP, isClosed, prepProgress } from './kds-utils';
import { HoldBadge, InstructionsBlock, StatusPill, TicketClock } from './KdsTicketCard';
import { useAgeTone } from './useNow';

const px = (steps: number) => (theme: any) => theme.spacing(steps);

// A side sheet from the medium window size up and a full-screen sheet on a phone. It is an EntDialog underneath, so it is a
// real modal: role="dialog" with a name, focus moves in and returns to the Details button, Escape closes, and the page behind
// is inert.
const SHEET_SX = {
  m: 0,
  marginInlineStart: 'auto',
  height: '100%',
  maxHeight: 'none',
  maxWidth: 'none',
  width: { compact: '100%', medium: 'min(100%, 32rem)' },
  borderRadius: { compact: 0, medium: 'var(--md-sys-shape-corner-extra-large) 0 0 var(--md-sys-shape-corner-extra-large)' },
} as const;

function TimelineRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <li className="flex items-center gap-3">
      <EntIcon name={icon} size={24} color="var(--md-sys-color-on-surface-variant)" />
      <span className="min-w-0 flex-1 text-m3-body-large">{label}</span>
      <span className="font-mono text-m3-body-large tabular-nums text-on-surface-variant">{value}</span>
    </li>
  );
}

/** How long ago the order was placed: the tone chip and its clock. It is its own component, so the sheet around it is not redrawn once a second. */
function SheetAge({ createdAt }: { createdAt: string }) {
  const { t } = useLocale();
  const age = AGE_STYLE[useAgeTone(createdAt)];
  return (
    <span className={`inline-flex items-center gap-1 rounded-m3-sm px-2 py-1 text-m3-label-large font-medium ${age.tone}`}>
      <EntIcon name={age.icon} size={20} />
      {t(age.labelKey)}
      <TicketClock createdAt={createdAt} className="font-mono tabular-nums" />
    </span>
  );
}

/** A copy of the ticket that exists only on paper: `print.css` hides everything else while it is on the page. */
function PrintTicket({ order, restaurantName }: { order: Order; restaurantName: string }) {
  const { t, locale, number, time, date } = useLocale();
  return createPortal(
    <div className="print-kitchen-ticket" aria-hidden="true" data-testid="print-ticket">
      <p className="print-kt-brand">{restaurantName}</p>
      <p className="print-kt-table">{tableLabelOf(t, order)}</p>
      <p className="print-kt-meta">
        #{order.number} · {date(order.createdAt)} {time(order.createdAt)}
      </p>
      <ul className="print-kt-lines">
        {order.lines.map((line) => (
          <li key={line.itemId}>
            <span className="print-kt-qty">{number(line.quantity)}×</span>
            <span className="print-kt-dish">
              {resolveLocalizedText(line.name, locale)}
              {/* The chosen options are a second line under the dish, as large as the quantity and never cut short. */}
              <LineOptions options={line.options} className="print-kt-opts" />
            </span>
          </li>
        ))}
      </ul>
      {order.instructions ? (
        <p className="print-kt-note">
          <strong>{t('kds.ticket.instructions')}:</strong> {order.instructions}
        </p>
      ) : null}
    </div>,
    document.body,
  );
}

interface Props {
  order: Order | null;
  restaurantName: string;
  busy: boolean;
  onClose: () => void;
  onAdvance: (order: Order) => void;
  onHold: (order: Order, hold: boolean) => void;
  onToggle: (order: Order, itemId: string) => void;
  onCancel: (order: Order) => void;
}

/**
 * Everything about one order: the prep checklist (each tick is saved at once), the note, the timeline, the bill and the
 * actions the order's status allows. Cancelling asks first in a confirmation dialog, because it cannot be undone.
 */
function OrderDetailSheet({ order, restaurantName, busy, onClose, onAdvance, onHold, onToggle, onCancel }: Props) {
  const { t, locale, number, time, date } = useLocale();
  const [confirming, setConfirming] = React.useState(false);

  // The sheet fades out after `order` goes back to null, so it keeps showing the last order until it has gone.
  const lastOrder = React.useRef<Order | null>(null);
  if (order) lastOrder.current = order;
  const shown = order ?? lastOrder.current;

  if (!shown) return null;

  const closed = isClosed(shown.status);
  const next = NEXT_STEP[shown.status];
  const table = tableLabelOf(t, shown);
  const checked = shown.prepChecked ?? [];
  const { done, total } = prepProgress(shown);

  const today = new Date().toDateString();
  const sameDay = (iso: string) => new Date(iso).toDateString() === today;
  const when = (iso: string | null | undefined) => (iso ? (sameDay(iso) ? time(iso) : `${date(iso)}, ${time(iso)}`) : t('kds.sheet.notYet'));

  const confirmCancel = () => {
    setConfirming(false);
    onCancel(shown);
  };

  return (
    <>
      <EntDialog
        open={!!order}
        onClose={onClose}
        title={`${table} · #${shown.number}`}
        sx={SHEET_SX}
        data-testid="kds-detail-sheet"
        actions={
          <>
            <EntButton variant="text" onClick={onClose} data-testid="kds-detail-close" sx={{ minHeight: px(11) }}>
              {t('common.close')}
            </EntButton>
            {!closed && next ? (
              <EntButton
                size="medium"
                icon={STATUS_ICON[next.to]}
                loading={busy}
                onClick={() => onAdvance(shown)}
                data-testid="kds-detail-primary"
                sx={{ height: 'auto', minHeight: px(14), whiteSpace: 'normal', textAlign: 'center' }}
              >
                {t(next.labelKey)}
              </EntButton>
            ) : null}
          </>
        }
      >
        <div className="flex flex-col gap-6 text-on-surface">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill order={shown} />
            {!closed ? <SheetAge createdAt={shown.createdAt} /> : null}
            {shown.onHold ? <HoldBadge /> : null}
          </div>

          {shown.instructions ? <InstructionsBlock text={shown.instructions} /> : null}

          <section aria-labelledby="kds-sheet-checklist" className="flex flex-col gap-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 id="kds-sheet-checklist" className="m-0 text-m3-title-medium">
                {t('kds.sheet.checklist')}
              </h3>
              <p className="m-0 text-m3-label-large text-on-surface-variant" data-testid="kds-sheet-progress">
                {t('kds.ticket.checked', { done: number(done), total: number(total) })}
              </p>
            </div>
            <ul className="m-0 flex list-none flex-col p-0" data-testid="prep-checklist">
              {shown.lines.map((line) => {
                const on = checked.includes(line.itemId);
                return (
                  <li key={line.itemId}>
                    <label className="flex min-h-12 cursor-pointer items-center gap-2 py-1">
                      <EntCheckbox checked={on} disabled={closed} onChange={() => onToggle(shown, line.itemId)} />
                      {line.dietary ? <DietaryMarker type={line.dietary} /> : null}
                      {/* The options are inside the label: two rows of the same dish with different choices read differently to a screen reader too. */}
                      <span className={`min-w-0 flex-1 ${on ? 'text-on-surface-variant line-through' : ''}`}>
                        <span className="block break-words text-m3-title-medium">{resolveLocalizedText(line.name, locale)}</span>
                        <LineOptions options={line.options} className="block break-words text-m3-body-large" />
                      </span>
                      <span className="font-mono text-m3-title-medium font-medium tabular-nums">×{number(line.quantity)}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="kds-sheet-timeline" className="flex flex-col gap-3">
            <h3 id="kds-sheet-timeline" className="m-0 text-m3-title-medium">
              {t('kds.sheet.timeline')}
            </h3>
            <ol className="m-0 flex list-none flex-col gap-3 p-0" data-testid="kds-timeline">
              <TimelineRow icon="receipt_long" label={t('kds.sheet.placed')} value={when(shown.createdAt)} />
              <TimelineRow icon="task_alt" label={t('kds.sheet.accepted')} value={when(shown.acceptedAt)} />
              <TimelineRow icon={shown.status === 'cancelled' ? 'cancel' : 'check_circle'} label={t('kds.sheet.closed')} value={when(shown.closedAt)} />
            </ol>
          </section>

          <section aria-labelledby="kds-sheet-bill" className="flex flex-col gap-3">
            <h3 id="kds-sheet-bill" className="m-0 text-m3-title-medium">
              {t('kds.sheet.bill')}
            </h3>
            <PriceBreakdown totals={shown.totals} />
            <p className="m-0 text-m3-body-medium text-on-surface-variant">
              {t('order.payment')}: {shown.paymentMethod === 'upi' ? t('cart.upi') : t('cart.cash')}
              {shown.promoCode ? ` · ${shown.promoCode}` : ''}
            </p>
          </section>

          <div className="flex flex-wrap gap-2">
            {!closed ? (
              <EntButton
                variant="tonal"
                icon={shown.onHold ? 'play_circle' : 'pause_circle'}
                onClick={() => onHold(shown, !shown.onHold)}
                data-testid="kds-detail-hold"
                sx={{ height: 'auto', minHeight: px(11), whiteSpace: 'normal', textAlign: 'center' }}
              >
                {shown.onHold ? t('kds.sheet.resume') : t('kds.sheet.hold')}
              </EntButton>
            ) : null}
            <EntButton
              variant="outlined"
              icon="print"
              onClick={() => window.print()}
              data-testid="kds-detail-print"
              sx={{ height: 'auto', minHeight: px(11), whiteSpace: 'normal', textAlign: 'center' }}
            >
              {t('kds.sheet.print')}
            </EntButton>
            {!closed ? (
              <EntButton
                variant="outlined"
                icon="cancel"
                onClick={() => setConfirming(true)}
                data-testid="kds-detail-cancel"
                sx={{ height: 'auto', minHeight: px(11), whiteSpace: 'normal', textAlign: 'center', color: 'error.main', borderColor: 'error.main' }}
              >
                {t('kds.sheet.cancel')}
              </EntButton>
            ) : null}
          </div>
        </div>
      </EntDialog>

      <EntDialog
        open={confirming && !!order}
        destructive
        icon="warning"
        onClose={() => setConfirming(false)}
        title={t('kds.cancelDialog.title', { number: shown.number })}
        data-testid="kds-cancel-dialog"
        actions={
          <>
            <EntButton variant="text" onClick={() => setConfirming(false)} data-testid="kds-cancel-keep" sx={{ minHeight: px(11) }}>
              {t('kds.cancelDialog.keep')}
            </EntButton>
            <EntButton
              variant="text"
              onClick={confirmCancel}
              data-testid="kds-cancel-confirm"
              sx={{ minHeight: px(11), color: 'error.main' }}
            >
              {t('kds.cancelDialog.confirm')}
            </EntButton>
          </>
        }
      >
        {t('kds.cancelDialog.body', { table })}
      </EntDialog>

      {order ? <PrintTicket order={order} restaurantName={restaurantName} /> : null}
    </>
  );
}

/** Memoised: a page redraw for another ticket (or a keystroke in the search) leaves the sheet alone while its order and handlers are the same. */
export const KdsOrderDetailSheet = React.memo(OrderDetailSheet);
