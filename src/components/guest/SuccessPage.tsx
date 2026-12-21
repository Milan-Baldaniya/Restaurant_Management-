'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { EntButton } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { readOrders } from '@/lib/guest-session';
import { getServices, type Order } from '@/lib/services';
import { OrderSlip, tableLabelOf } from '@/components/restaurant/OrderSlip';
import { OrderStatusStepper } from '@/components/restaurant/OrderStatusStepper';
import { ReceiptDialog } from '@/components/restaurant/ReceiptDialog';
import { FoodLoader } from '@/components/ui/FoodLoader';
import { OrderingShell, TableBadge } from './OrderingShell';
import { PortalSplash } from './PortalSplash';
import { OrderReviewPrompt } from './v2/OrderReviewPrompt';
import { useOrderingEntry } from './useOrderingEntry';

const px44 = (theme: any) => theme.spacing(11);
const px56 = (theme: any) => theme.spacing(14);

/**
 * Order placed, and then the live status of it. The same page is the detail view for any order from "My orders". The status
 * comes from the orders service, which owns how it stays fresh (a timer today, Realtime in Phase 3), so this page runs no
 * timer of its own.
 */
export function SuccessPage() {
  const { slug } = useParams<{ slug: string }>();
  const orderId = useSearchParams().get('order');
  const entry = useOrderingEntry();
  const { t } = useLocale();
  const [order, setOrder] = React.useState<Order | null>(null);
  const [settled, setSettled] = React.useState(false);
  const [receiptOpen, setReceiptOpen] = React.useState(false);

  const restaurant = entry?.restaurant;
  React.useEffect(() => {
    if (!restaurant) return;
    if (!orderId) return setSettled(true);
    const known = readOrders(slug).find((o) => o.id === orderId) ?? { id: orderId, tableNumber: null, placedAt: '' };
    return getServices(slug).orders.watchOrders(restaurant, [known], (orders) => {
      setOrder(orders[0] ?? null);
      setSettled(true);
    });
  }, [slug, restaurant, orderId]);

  if (!entry) return <PortalSplash />;

  if (!settled) {
    return (
      <OrderingShell entry={entry}>
        <FoodLoader fullScreen={false} text={t('common.loading')} />
      </OrderingShell>
    );
  }

  if (!order) {
    return (
      <OrderingShell entry={entry}>
        <section className="flex max-w-xl flex-col items-start gap-4 py-8" data-testid="order-missing">
          <h1 className="m-0 text-m3-headline-large m3-medium:text-m3-display-small">{t('order.missing')}</h1>
          <p className="m-0 text-m3-body-large text-on-surface-variant">{t('order.missingBody')}</p>
          <EntButton component={Link} href={`/r/${slug}/menu`} size="medium" icon="menu_book" sx={{ height: 'auto', minHeight: px56 }}>{t('cart.browse')}</EntButton>
        </section>
      </OrderingShell>
    );
  }

  return (
    <OrderingShell entry={entry}>
      <section className="grid items-start gap-8 py-4 m3-expanded:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] m3-expanded:gap-12">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <TableBadge table={order.table} />
              <p className="m-0 font-mono text-m3-title-medium tabular-nums" data-testid="order-number">{t('order.number', { number: order.number })}</p>
            </div>
            <h1 className="m-0 text-m3-headline-large m3-medium:text-m3-display-small">{t('order.placed')}</h1>
          </div>

          <OrderStatusStepper status={order.status} />

          <div className="flex flex-col gap-3 m3-medium:flex-row m3-medium:flex-wrap">
            <EntButton component={Link} href={`/r/${slug}/menu`} size="medium" icon="restaurant_menu" data-testid="order-more" sx={{ width: { compact: '100%', medium: 'auto' }, height: 'auto', minHeight: px56, whiteSpace: 'normal' }}>
                {t('order.orderMore')}
              </EntButton>
            <EntButton
              size="medium"
              variant="tonal"
              icon="receipt_long"
              onClick={() => setReceiptOpen(true)}
              data-testid="view-receipt"
              sx={{ width: { compact: '100%', medium: 'auto' }, height: 'auto', minHeight: px56, whiteSpace: 'normal' }}
            >
              {t('order.viewReceipt')}
            </EntButton>
          </div>
          <EntButton component={Link} href={`/r/${slug}/orders`} variant="text" icon="list_alt" data-testid="my-orders" sx={{ alignSelf: 'flex-start', minHeight: px44 }}>{t('order.myOrders')}</EntButton>
          {order.status === 'completed' ? <OrderReviewPrompt entry={entry} orderId={order.id} /> : null}
        </div>

        <div className="rounded-m3-xl bg-surface-container p-4 m3-medium:p-6">
          <div className="mx-auto w-full max-w-md">
            <OrderSlip order={order} />
          </div>
        </div>
      </section>

      <ReceiptDialog open={receiptOpen} onClose={() => setReceiptOpen(false)} order={order} restaurant={entry.restaurant} />
    </OrderingShell>
  );
}

export { tableLabelOf };
