'use client';

import * as React from 'react';
import { EntButton, EntDialog, EntIcon, EntTextField, useWindowSizeClass, type EntDialogProps } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { lineOptionsText } from '@/lib/ordering/cart-lines';
import type { Invoice, Order } from '@/lib/services/types';
import { useVenue } from '../venue/useVenue';
import { itemsSummary } from '../orders/orders-model';
import { tableText } from '../orders/OrdersResults';
import type { ZoneFormat } from '../orders/time';
import { BusinessDetailsBanner } from './BusinessDetailsBanner';
import { READY_ORDERS, useReadyOrders } from './hooks';
import { IssueInvoiceDialog } from './IssueInvoiceDialog';
import { useMoney } from './money';

// EntDialog forwards `fullScreen` to MUI's Dialog, but its type declaration leaves it out.
const Dialog = EntDialog as React.ComponentType<EntDialogProps & { fullScreen?: boolean }>;

const px44 = (theme: any) => theme.spacing(11);

function Row({ order, fmt, money, disabled, onIssue }: { order: Order; fmt: ZoneFormat; money: (n: number) => string; disabled: boolean; onIssue: (order: Order) => void }) {
  const { t, locale } = useLocale();
  const at = Date.parse(order.createdAt);
  const { shown, more } = itemsSummary(order, (l) => resolveLocalizedText(l.name, locale), 2, (l) => lineOptionsText(l.options, locale));
  const guest = order.guest?.name;
  return (
    <li className="flex flex-col gap-3 border-b border-outline-variant py-4 first:pt-0 last:border-b-0 last:pb-0 m3-medium:flex-row m3-medium:items-center" data-testid={`ready-order-${order.number}`}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="m-0 text-m3-title-small">
          <span className="font-mono tabular-nums">#{order.number}</span> <span className="font-normal text-on-surface-variant">· {tableText(t, order)}</span>
        </p>
        <p className="m-0 text-m3-body-small text-on-surface-variant">
          {fmt.dateTime(at)}
          {guest ? ` · ${guest}` : ''}
        </p>
        <p className="m-0 line-clamp-3 break-words text-m3-body-medium text-on-surface-variant">
          {shown}
          {more > 0 ? ` ${t('adminInvoices.ready.moreItems', { n: more })}` : ''}
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 m3-medium:justify-end">
        <span className="text-m3-title-small tabular-nums">{money(order.totals.total)}</span>
        <EntButton
          variant="tonal"
          icon="receipt_long"
          onClick={() => onIssue(order)}
          disabled={disabled}
          sx={{ minHeight: px44 }}
          aria-label={t('adminInvoices.ready.issueFor', { number: order.number })}
          data-testid={`ready-issue-${order.number}`}
        >
          {t('adminInvoices.ready.issue')}
        </EntButton>
      </div>
    </li>
  );
}

/**
 * The newest served orders that have no invoice yet, each with "Issue invoice". Issuing opens the small buyer dialog; once the
 * invoice exists the list closes and the invoice opens.
 */
export function ReadyToInvoiceDialog({ fmt, businessReady, onClose, onIssued }: { fmt: ZoneFormat; businessReady: boolean | null; onClose: () => void; onIssued: (invoice: Invoice) => void }) {
  const { t } = useLocale();
  const { restaurant, admin } = useVenue();
  const size = useWindowSizeClass();
  const money = useMoney(restaurant.currency);
  const { state, reload } = useReadyOrders(admin, restaurant, true);
  const [find, setFind] = React.useState('');
  const [issuing, setIssuing] = React.useState<Order | null>(null);

  const needle = find.trim().replace(/^#/, '').toLowerCase();
  const shown = React.useMemo(
    () => (needle ? state.orders.filter((o) => o.number.includes(needle) || (o.guest?.name?.toLowerCase().includes(needle) ?? false)) : state.orders),
    [state.orders, needle],
  );

  return (
    <>
      <Dialog
        open
        onClose={onClose}
        fullScreen={size === 'compact'}
        title={t('adminInvoices.ready.title')}
        sx={{ maxWidth: 640 }}
        data-testid="ready-dialog"
        actions={
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }} data-testid="ready-close">
            {t('common.close')}
          </EntButton>
        }
      >
        <div className="flex flex-col gap-4 pt-2 text-on-surface">
          {businessReady === false ? <BusinessDetailsBanner compact /> : null}
          <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('adminInvoices.ready.body', { count: READY_ORDERS })}</p>

          {state.status === 'loading' ? (
            <div role="status" aria-live="polite" className="flex flex-col gap-3" data-testid="ready-loading">
              <span className="sr-only">{t('adminInvoices.ready.loading')}</span>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex flex-col gap-2 rounded-m3-md bg-surface-container-low p-4">
                  <div className="h-4 w-1/3 rounded-m3-xs bg-surface-container-high" />
                  <div className="h-4 w-4/5 rounded-m3-xs bg-surface-container-high" />
                </div>
              ))}
            </div>
          ) : state.status === 'error' ? (
            <div role="alert" className="flex flex-col items-start gap-3 rounded-m3-lg bg-error-container p-4 text-on-error-container" data-testid="ready-error">
              <p className="m-0 flex items-center gap-2 text-m3-title-small">
                <EntIcon name="error" size={24} />
                {t('adminInvoices.ready.errorTitle')}
              </p>
              <EntButton variant="tonal" icon="refresh" onClick={() => void reload()} sx={{ minHeight: px44 }} data-testid="ready-retry">
                {t('common.retry')}
              </EntButton>
            </div>
          ) : state.orders.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-m3-lg border border-outline-variant px-4 py-10 text-center" data-testid="ready-empty">
              <EntIcon name="task_alt" size={40} className="text-on-surface-variant" />
              <p className="m-0 text-m3-title-medium">{t('adminInvoices.ready.emptyTitle')}</p>
              <p className="m-0 max-w-sm text-m3-body-medium text-on-surface-variant">{t('adminInvoices.ready.emptyBody')}</p>
            </div>
          ) : (
            <>
              {state.orders.length > 5 ? (
                <EntTextField
                  label={t('adminInvoices.ready.find')}
                  value={find}
                  onChange={(e) => setFind(e.target.value)}
                  leadingIcon="search"
                  autoComplete="off"
                  slotProps={{ htmlInput: { maxLength: 40, 'data-testid': 'ready-find' } }}
                />
              ) : null}
              {shown.length === 0 ? (
                <p className="m-0 text-m3-body-medium text-on-surface-variant" data-testid="ready-no-match">
                  {t('adminInvoices.ready.noMatch')}
                </p>
              ) : (
                <ul className="m-0 flex list-none flex-col p-0" aria-label={t('adminInvoices.ready.title')} data-testid="ready-list">
                  {shown.map((order) => (
                    <Row key={order.id} order={order} fmt={fmt} money={money} disabled={businessReady === false} onIssue={setIssuing} />
                  ))}
                </ul>
              )}
              {state.truncated ? <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminInvoices.ready.truncated', { count: READY_ORDERS })}</p> : null}
            </>
          )}
        </div>
      </Dialog>

      {issuing ? <IssueInvoiceDialog order={issuing} onClose={() => setIssuing(null)} onIssued={onIssued} /> : null}
    </>
  );
}
