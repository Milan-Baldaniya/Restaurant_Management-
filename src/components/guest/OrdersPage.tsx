'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { EntButton, EntIcon, EntTabs } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { readOrders } from '@/lib/guest-session';
import { optionsText } from '@/lib/menu/options-text';
import { getServices, type Order } from '@/lib/services';
import { STATUS_ICON } from '@/components/restaurant/OrderStatusStepper';
import { STATUS_TONE, tableLabelOf } from '@/components/restaurant/OrderSlip';
import { FoodLoader } from '@/components/ui/FoodLoader';
import { OrderingShell } from './OrderingShell';
import { PortalSplash } from './PortalSplash';
import { useOrderingEntry } from './useOrderingEntry';

const px56 = (theme: any) => theme.spacing(14);
const isActive = (o: Order) => o.status !== 'completed' && o.status !== 'cancelled';

function OrderRow({ order, slug }: { order: Order; slug: string }) {
  const { t, locale, time, currency } = useLocale();
  // "Burger (Large, Extra cheese) ×2": the choices are part of what was ordered.
  const summary = order.lines
    .map((l) => {
      const choices = optionsText(l.options, locale);
      return `${resolveLocalizedText(l.name, locale)}${choices ? ` (${choices})` : ''} ×${l.quantity}`;
    })
    .join(', ');
  return (
    <li>
      <Link
        href={`/r/${slug}/success?order=${encodeURIComponent(order.id)}`}
        aria-label={t('orders.open', { number: order.number })}
        data-testid={`order-row-${order.id}`}
        className="md-state-layer flex flex-col gap-2 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 text-on-surface no-underline hover:text-on-surface hover:no-underline"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="m-0 text-m3-title-medium">
            {tableLabelOf(t, order)} · <span className="font-mono tabular-nums">#{order.number}</span>
          </p>
          <span className={`inline-flex items-center gap-1 rounded-m3-sm px-2 py-1 text-m3-label-large font-medium ${STATUS_TONE[order.status]}`} data-status={order.status}>
            <EntIcon name={STATUS_ICON[order.status]} size={18} />
            {t(`order.status.${order.status}`)}
          </span>
        </div>
        <p className="m-0 line-clamp-2 text-m3-body-medium text-on-surface-variant">{summary}</p>
        <div className="flex items-center justify-between gap-2 text-m3-body-medium text-on-surface-variant">
          <span className="font-mono tabular-nums">{time(order.createdAt)}</span>
          <span className="font-mono text-m3-title-medium tabular-nums text-on-surface">{currency(order.totals.total)}</span>
        </div>
      </Link>
    </li>
  );
}

/** Every order placed on this device for this restaurant, newest first, split into what is still in progress and what is done. */
export function OrdersPage() {
  const { slug } = useParams<{ slug: string }>();
  const entry = useOrderingEntry();
  const { t } = useLocale();
  const [orders, setOrders] = React.useState<Order[]>([]);
  const [loaded, setLoaded] = React.useState(false);
  const [tab, setTab] = React.useState<'active' | 'previous'>('active');

  const restaurant = entry?.restaurant;
  React.useEffect(() => {
    if (!restaurant) return;
    const known = readOrders(slug);
    if (known.length === 0) return setLoaded(true);
    return getServices(slug).orders.watchOrders(restaurant, known, (next) => {
      setOrders(next);
      setLoaded(true);
    });
  }, [slug, restaurant]);

  if (!entry) return <PortalSplash />;

  const active = orders.filter(isActive);
  const previous = orders.filter((o) => !isActive(o));
  const shown = tab === 'active' ? active : previous;

  return (
    <OrderingShell entry={entry}>
      <section className="mx-auto flex w-full max-w-3xl flex-col gap-4 py-2">
        <h1 className="m-0 text-m3-headline-large m3-medium:text-m3-display-small">{t('orders.title')}</h1>

        <EntTabs
          value={tab}
          onChange={(v: string) => setTab(v as 'active' | 'previous')}
          tabs={[
            { value: 'active', label: t('orders.active'), badge: active.length || undefined },
            { value: 'previous', label: t('orders.previous') },
          ]}
          data-testid="orders-tabs"
        />

        {!loaded ? <FoodLoader fullScreen={false} text={t('common.loading')} /> : null}

        {loaded && shown.length > 0 ? (
          <ul className="m-0 flex list-none flex-col gap-3 p-0" data-testid="orders-list">
            {shown.map((o) => <OrderRow key={o.id} order={o} slug={slug} />)}
          </ul>
        ) : null}

        {loaded && shown.length === 0 ? (
          <div className="flex flex-col items-start gap-3 py-6" data-testid="orders-empty">
            <h2 className="m-0 text-m3-title-large">{tab === 'active' ? t('orders.emptyActive') : t('orders.emptyPrevious')}</h2>
            <p className="m-0 text-m3-body-large text-on-surface-variant">{t('orders.emptyBody')}</p>
            <EntButton component={Link} href={`/r/${slug}/menu`} size="medium" icon="menu_book" sx={{ height: 'auto', minHeight: px56 }}>{t('cart.browse')}</EntButton>
          </div>
        ) : null}
      </section>
    </OrderingShell>
  );
}
