'use client';

import * as React from 'react';
import { useLocale } from '@/i18n';
import type { CustomerDetail } from '@/lib/platform/types';
import { StatCard } from '@/components/admin/venue/StatCard';
import { useSourceLabel } from '../fields';
import { GuestLinkCard } from '../ShareBlocks';
import { Panel, useRelativeDate } from '../ui';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-m3-body-medium text-on-surface-variant">{label}</dt>
      <dd className="m-0 min-w-0 break-words text-m3-body-large">{children}</dd>
    </>
  );
}

/** What the customer has built and sold, and the contact details on file: the numbers first, then the guest link and the account. */
export function OverviewSection({ customer, guestUrl }: { customer: CustomerDetail; guestUrl: string }) {
  const { t, number, currency, date, time } = useLocale();
  const relative = useRelativeDate();
  const sourceLabel = useSourceLabel();
  const { stats, account } = customer;
  const none = t('platform.detail.notGiven');
  const lastOrder = stats.lastOrderAt;

  return (
    <>
      <section aria-label={t('platform.detail.statsLabel')}>
        <dl className="m-0 grid grid-cols-2 gap-3 m3-medium:grid-cols-3 m3-medium:gap-4">
          <StatCard id="dishes" label={t('platform.detail.dishes')} value={number(stats.dishes)} note={t('platform.detail.dishesNote')} />
          <StatCard id="tables" label={t('platform.detail.tables')} value={number(stats.tables)} note={t('platform.detail.tablesNote')} />
          <StatCard id="orders-total" label={t('platform.detail.ordersTotal')} value={number(stats.ordersTotal)} note={t('platform.detail.ordersTotalNote')} />
          <StatCard id="orders-30d" label={t('platform.detail.orders30d')} value={number(stats.orders30d)} note={t('platform.detail.orders30dNote')} />
          <StatCard id="revenue-30d" label={t('platform.detail.revenue30d')} value={currency(Math.round(stats.revenue30d), customer.currency)} note={t('platform.detail.revenueNote')} />
          <StatCard
            id="last-order"
            label={t('platform.detail.lastOrder')}
            value={lastOrder ? relative(lastOrder) : t('platform.detail.noOrdersYet')}
            note={lastOrder ? `${date(lastOrder)}, ${time(lastOrder)}` : t('platform.detail.noOrdersNote')}
          />
        </dl>
        {customer.plan === 'free' ? (
          <p className="m-0 mt-3 text-m3-body-medium text-on-surface-variant" data-testid="free-orders-note">
            {t('platform.detail.freeOrdersNote')}
          </p>
        ) : null}
      </section>

      <div className="grid grid-cols-1 gap-4 m3-xlarge:grid-cols-2 m3-xlarge:items-start">
        <Panel title={t('platform.detail.guestLinkTitle')} note={customer.plan === 'free' ? t('platform.done.guestNoteFree') : t('platform.done.guestNotePro')}>
          <GuestLinkCard url={guestUrl} slug={customer.slug} />
        </Panel>

        <Panel title={t('platform.detail.accountTitle')} data-testid="overview-account">
          <dl className="m-0 grid grid-cols-1 gap-x-4 gap-y-2 m3-medium:grid-cols-[9rem_minmax(0,1fr)]">
            <Row label={t('platform.crm.contactName')}>{account.contactName || none}</Row>
            <Row label={t('platform.crm.contactEmail')}>
              {account.contactEmail ? (
                <a href={`mailto:${account.contactEmail}`} className="break-all text-primary hover:underline">
                  {account.contactEmail}
                </a>
              ) : (
                none
              )}
            </Row>
            <Row label={t('platform.crm.contactPhone')}>
              {account.contactPhone ? (
                <a href={`tel:${account.contactPhone}`} className="text-primary hover:underline">
                  {account.contactPhone}
                </a>
              ) : (
                none
              )}
            </Row>
            <Row label={t('platform.crm.city')}>{account.city || none}</Row>
            <Row label={t('platform.fields.source')}>{sourceLabel(account.source) || none}</Row>
            <Row label={t('platform.crm.trialEnds')}>{account.trialEndsAt ? date(account.trialEndsAt) : none}</Row>
            <Row label={t('platform.detail.customerSince')}>{date(customer.createdAt)}</Row>
            <Row label={t('platform.detail.planChanged')}>{customer.planChangedAt ? date(customer.planChangedAt) : none}</Row>
          </dl>
        </Panel>
      </div>
    </>
  );
}
