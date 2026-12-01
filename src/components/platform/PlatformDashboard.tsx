'use client';

import * as React from 'react';
import Link from 'next/link';
import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { platform } from '@/lib/platform/service';
import type { PlatformOverview } from '@/lib/platform/types';
import { AdminPage } from '@/components/admin/AdminPage';
import { PageState } from '@/components/admin/venue/PageState';
import { StatCard } from '@/components/admin/venue/StatCard';
import { BTN, EmptyState, LinkButton, Panel, PlanChip, SlugPath, STATUS_ICON, useRelativeDate } from './ui';
import { usePlatformData } from './usePlatformData';

/** A share of the whole as a rounded percentage; nothing to share yet reads as 0. */
const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/** Free against Pro as one stacked bar: a share is one bar, not a chart. The words and numbers carry it, the fill only repeats it. */
function PackagesPanel({ overview }: { overview: PlatformOverview }) {
  const { t, number } = useLocale();
  const { customers, pro, free } = overview;
  const proShare = percent(pro, customers);
  const summary = t('platform.dashboard.packagesSummary', { pro: number(pro), free: number(free) });
  return (
    <Panel title={t('platform.dashboard.packages')} data-testid="dashboard-packages">
      <div role="img" aria-label={summary} className="flex h-3 overflow-hidden rounded-m3-full bg-surface-container-highest" data-testid="packages-bar">
        {customers > 0 ? <span className="block h-full bg-primary" style={{ width: `${(pro / customers) * 100}%` }} /> : null}
      </div>
      <dl className="m-0 mt-4 grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <dt className="flex items-center gap-2 text-m3-label-large text-on-surface-variant">
            <EntIcon name="workspace_premium" size={18} />
            {t('platform.plan.pro')}
          </dt>
          <dd className="m-0 text-m3-headline-small tabular-nums" data-testid="packages-pro">
            {number(pro)}
          </dd>
          <dd className="m-0 text-m3-body-small text-on-surface-variant">{customers > 0 ? t('platform.dashboard.share', { percent: number(proShare) }) : t('platform.dashboard.none')}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="flex items-center gap-2 text-m3-label-large text-on-surface-variant">
            <EntIcon name="qr_code_2" size={18} />
            {t('platform.plan.free')}
          </dt>
          <dd className="m-0 text-m3-headline-small tabular-nums" data-testid="packages-free">
            {number(free)}
          </dd>
          <dd className="m-0 text-m3-body-small text-on-surface-variant">{customers > 0 ? t('platform.dashboard.share', { percent: number(100 - proShare) }) : t('platform.dashboard.none')}</dd>
        </div>
      </dl>
    </Panel>
  );
}

/** Where customers stand with the company, as a short ranked list with thin bars against the whole. */
function PipelinePanel({ overview }: { overview: PlatformOverview }) {
  const { t, number } = useLocale();
  const rows = [
    { key: 'active', icon: STATUS_ICON.active, label: t('platform.status.active'), count: overview.active },
    { key: 'trial', icon: STATUS_ICON.trial, label: t('platform.status.trial'), count: overview.trial },
    { key: 'lead', icon: STATUS_ICON.lead, label: t('platform.dashboard.leads'), count: overview.leads },
    { key: 'suspended', icon: STATUS_ICON.suspended, label: t('platform.dashboard.suspended'), count: overview.suspended },
  ] as const;
  return (
    <Panel title={t('platform.dashboard.pipeline')} data-testid="dashboard-pipeline">
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {rows.map((row) => (
          <li key={row.key} data-testid={`pipeline-${row.key}`} className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2 text-m3-body-large">
                <EntIcon name={row.icon} size={20} className="shrink-0 text-on-surface-variant" />
                {row.label}
              </span>
              <span className="text-m3-title-medium tabular-nums">{number(row.count)}</span>
            </div>
            <div aria-hidden="true" className="h-1 overflow-hidden rounded-m3-full bg-surface-container-highest">
              <span className="block h-full bg-primary" style={{ width: `${percent(row.count, overview.customers)}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function RecentPanel({ overview }: { overview: PlatformOverview }) {
  const { t } = useLocale();
  const relative = useRelativeDate();
  return (
    <Panel
      title={t('platform.dashboard.recent')}
      note={t('platform.dashboard.recentNote')}
      data-testid="dashboard-recent"
      actions={
        <LinkButton component={Link} href="/platform/customers" variant="text" trailingIcon="chevron_right" sx={BTN}>
          {t('platform.dashboard.allCustomers')}
        </LinkButton>
      }
    >
      <ul className="m-0 flex list-none flex-col p-0">
        {overview.recent.map((customer, index) => (
          <li key={customer.id} className={index === 0 ? '' : 'border-t border-outline-variant'}>
            <Link
              href={`/platform/customers/${customer.id}`}
              data-testid={`recent-${customer.slug}`}
              className="md-state-layer -mx-2 flex min-h-14 items-center justify-between gap-3 rounded-m3-md px-2 py-2 text-on-surface no-underline hover:text-on-surface hover:no-underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
            >
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-m3-title-small">{customer.name}</span>
                <SlugPath slug={customer.slug} className="!break-normal truncate" />
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <PlanChip plan={customer.plan} />
                <span className="text-m3-body-small text-on-surface-variant">{relative(customer.createdAt)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** The company's overview: how many customers, on which package, where each stands, and the newest ones. */
export function PlatformDashboard() {
  const { t, number } = useLocale();
  const { data, error, reload } = usePlatformData(() => platform.overview(), 'overview');

  const addCustomer = (
    <LinkButton component={Link} href="/platform/customers/new" icon="person_add" sx={BTN} data-testid="add-customer">
      {t('platform.dashboard.addCustomer')}
    </LinkButton>
  );

  if (!data) {
    return (
      <AdminPage>
        <PageState failed={error !== null} onRetry={reload} />
      </AdminPage>
    );
  }

  const none = data.customers === 0;
  return (
    <AdminPage description={t('platform.dashboard.description')} actions={addCustomer}>
      <section aria-label={t('platform.dashboard.statsLabel')}>
        <dl className="m-0 grid grid-cols-1 gap-3 m3-medium:grid-cols-3 m3-medium:gap-4">
          <StatCard
            id="customers"
            label={t('platform.dashboard.customers')}
            value={number(data.customers)}
            note={none ? t('platform.dashboard.noneYet') : t('platform.dashboard.newThisMonth', { count: number(data.newThisMonth) })}
          />
          <StatCard
            id="pro"
            label={t('platform.dashboard.proCustomers')}
            value={number(data.pro)}
            note={none ? t('platform.dashboard.noneYet') : t('platform.dashboard.proNote', { percent: number(percent(data.pro, data.customers)) })}
          />
          <StatCard id="orders" label={t('platform.dashboard.orders30d')} value={number(data.ordersLast30d)} note={t('platform.dashboard.ordersNote')} />
        </dl>
      </section>

      {none ? (
        <EmptyState
          icon="storefront"
          title={t('platform.dashboard.emptyTitle')}
          body={t('platform.dashboard.emptyBody')}
          action={
            <LinkButton component={Link} href="/platform/customers/new" icon="person_add" sx={BTN} data-testid="empty-add-customer">
              {t('platform.dashboard.addCustomer')}
            </LinkButton>
          }
          data-testid="dashboard-empty"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 m3-expanded:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] m3-expanded:items-start">
          <RecentPanel overview={data} />
          <div className="flex min-w-0 flex-col gap-4">
            <PackagesPanel overview={data} />
            <PipelinePanel overview={data} />
          </div>
        </div>
      )}
    </AdminPage>
  );
}
