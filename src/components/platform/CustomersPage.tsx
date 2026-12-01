'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { EntButton, EntIcon, EntSearch, useWindowSizeClass } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { platformErrorText } from '@/lib/platform/errors';
import { platform } from '@/lib/platform/service';
import { PLANS, STATUSES, type CustomerFilters, type CustomerRow, type CustomerStatus, type Plan } from '@/lib/platform/types';
import { AdminPage } from '@/components/admin/AdminPage';
import { PageState } from '@/components/admin/venue/PageState';
import { AppSelect } from '@/components/ui/AppSelect';
import { BTN, EmptyState, ErrorNote, LinkButton, PlanChip, SlugPath, StatusChip, px44, useRelativeDate } from './ui';
import { usePlatformData } from './usePlatformData';

export const PAGE_SIZE = 50;
const SEARCH_DELAY_MS = 300;

const asPlan = (value: string | null): Plan | '' => (PLANS as readonly string[]).includes(value ?? '') ? (value as Plan) : '';
const asStatus = (value: string | null): CustomerStatus | '' => ((STATUSES as readonly string[]).includes(value ?? '') ? (value as CustomerStatus) : '');
const asPage = (value: string | null) => Math.max(1, Math.floor(Number(value) || 1));

/** The owner shown for a customer: the first active owner's email, and how many more there are. */
function OwnerCell({ row }: { row: CustomerRow }) {
  const { t, number } = useLocale();
  if (row.owners.length === 0) return <span className="text-on-surface-variant">{t('platform.customers.noOwner')}</span>;
  return (
    <span className="break-all">
      {row.owners[0]}
      {row.owners.length > 1 ? <span className="text-on-surface-variant">{` ${t('platform.customers.moreOwners', { count: number(row.owners.length - 1) })}`}</span> : null}
    </span>
  );
}

function useOrdersText() {
  const { t, number } = useLocale();
  const relative = useRelativeDate();
  return {
    count: (row: CustomerRow) => number(row.orders30d),
    last: (row: CustomerRow) => (row.lastOrderAt ? t('platform.customers.lastOrder', { when: relative(row.lastOrderAt) }) : t('platform.customers.noOrdersYet')),
  };
}

// The name is the row's link; its ::after stretches over the whole row, so the row opens the customer with a real link underneath.
const ROW_LINK =
  "text-m3-title-small text-on-surface no-underline hover:text-on-surface hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary after:absolute after:inset-0 after:content-['']";

function CustomersTable({ rows }: { rows: CustomerRow[] }) {
  const { t, date } = useLocale();
  const orders = useOrdersText();
  return (
    <div className="overflow-hidden rounded-m3-lg border border-outline-variant bg-surface-container-low">
      <table className="w-full table-fixed border-collapse text-start" data-testid="customers-table">
        <caption className="sr-only">{t('platform.customers.listLabel')}</caption>
        {/* Column widths as shares of the table: the Created column appears from 1200px and the others make room for it. */}
        <colgroup>
          <col className="w-[30%] m3-large:w-[27%]" />
          <col className="w-[12%] m3-large:w-[10%]" />
          <col className="w-[16%] m3-large:w-[14%]" />
          <col className="w-[24%] m3-large:w-[22%]" />
          <col className="w-[18%] m3-large:w-[15%]" />
          <col className="hidden w-[12%] m3-large:table-column" />
        </colgroup>
        <thead>
          <tr className="border-b border-outline-variant text-m3-label-large text-on-surface-variant">
            <th scope="col" className="px-4 py-3 text-start font-medium">{t('platform.customers.colCustomer')}</th>
            <th scope="col" className="px-2 py-3 text-start font-medium">{t('platform.customers.colPlan')}</th>
            <th scope="col" className="px-2 py-3 text-start font-medium">{t('platform.customers.colStatus')}</th>
            <th scope="col" className="px-2 py-3 text-start font-medium">{t('platform.customers.colOwner')}</th>
            <th scope="col" className="px-2 py-3 text-end font-medium">{t('platform.customers.colOrders')}</th>
            <th scope="col" className="hidden px-4 py-3 text-start font-medium m3-large:table-cell">{t('platform.customers.colCreated')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} data-testid={`customer-${row.slug}`} className="md-state-layer relative border-b border-outline-variant align-top last:border-b-0">
              <td className="px-4 py-3">
                <Link href={`/platform/customers/${row.id}`} className={ROW_LINK}>
                  {row.name}
                </Link>
                <div>
                  <SlugPath slug={row.slug} />
                </div>
              </td>
              <td className="px-2 py-3"><PlanChip plan={row.plan} /></td>
              <td className="px-2 py-3"><StatusChip status={row.status} /></td>
              <td className="px-2 py-3 text-m3-body-medium">
                <OwnerCell row={row} />
                {row.city ? <div className="text-m3-body-small text-on-surface-variant">{row.city}</div> : null}
              </td>
              <td className="px-2 py-3 text-end">
                <div className="text-m3-title-small tabular-nums">{orders.count(row)}</div>
                <div className="text-m3-body-small text-on-surface-variant">{orders.last(row)}</div>
              </td>
              <td className="hidden px-4 py-3 text-m3-body-medium tabular-nums m3-large:table-cell">{date(row.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CustomerCards({ rows }: { rows: CustomerRow[] }) {
  const { t, date } = useLocale();
  const orders = useOrdersText();
  return (
    <ul aria-label={t('platform.customers.listLabel')} className="m-0 flex list-none flex-col gap-3 p-0" data-testid="customers-cards">
      {rows.map((row) => (
        <li key={row.id} data-testid={`customer-${row.slug}`} className="md-state-layer relative flex flex-col gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4">
          <div className="flex flex-col gap-1">
            <Link href={`/platform/customers/${row.id}`} className={`${ROW_LINK} !text-m3-title-medium`}>
              {row.name}
            </Link>
            <SlugPath slug={row.slug} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PlanChip plan={row.plan} />
            <StatusChip status={row.status} />
          </div>
          <p className="m-0 flex items-start gap-2 text-m3-body-medium">
            <EntIcon name="mail" size={18} className="mt-0.5 shrink-0 text-on-surface-variant" />
            <OwnerCell row={row} />
          </p>
          {row.city ? (
            <p className="m-0 flex items-start gap-2 text-m3-body-medium">
              <EntIcon name="location_on" size={18} className="mt-0.5 shrink-0 text-on-surface-variant" />
              {row.city}
            </p>
          ) : null}
          <p className="m-0 text-m3-body-small text-on-surface-variant">
            {t('platform.customers.ordersCard', { count: orders.count(row) })} · {orders.last(row)} · {t('platform.customers.createdOn', { date: date(row.createdAt) })}
          </p>
        </li>
      ))}
    </ul>
  );
}

/**
 * The customer register: search, plan and status filters (kept in the address, so a view can be shared and the back button works),
 * and the list 50 at a time as a table from 840px and as cards below it.
 */
export function CustomersPage() {
  const { t, number } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const wide = ['expanded', 'large', 'xlarge'].includes(useWindowSizeClass());

  const q = params.get('q') ?? '';
  const plan = asPlan(params.get('plan'));
  const status = asStatus(params.get('status'));
  const page = asPage(params.get('page'));

  const [search, setSearch] = React.useState(q);
  // The address is the source of truth for the filters; a search typed here reaches it after a short pause, once per burst of typing.
  const update = React.useCallback(
    (patch: Partial<Record<'q' | 'plan' | 'status' | 'page', string>>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  React.useEffect(() => setSearch(q), [q]);
  React.useEffect(() => {
    if (search.trim() === q.trim()) return;
    const timer = setTimeout(() => update({ q: search.trim(), page: '' }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, q, update]);

  const filters: CustomerFilters = { q, plan, status, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE };
  const { data, error, loading, reload } = usePlatformData(() => platform.customers(filters), `${q}|${plan}|${status}|${page}`);

  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // A page past the end (the list got shorter, or the address was edited) goes back to the last one that exists.
  React.useEffect(() => {
    if (data && page > pages) update({ page: pages > 1 ? String(pages) : '' });
  }, [data, page, pages, update]);

  const anyFilter = Boolean(q || plan || status);
  const clear = () => {
    setSearch('');
    router.replace(pathname, { scroll: false });
  };

  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);
  const rangeText = total === 0 ? '' : total <= PAGE_SIZE ? t('platform.customers.count', { count: number(total) }) : t('platform.customers.range', { from: number(first), to: number(last), total: number(total) });

  const addCustomer = (
    <LinkButton component={Link} href="/platform/customers/new" icon="person_add" sx={BTN} data-testid="add-customer">
      {t('platform.dashboard.addCustomer')}
    </LinkButton>
  );

  return (
    <AdminPage description={t('platform.customers.description')} actions={addCustomer}>
      {/* From 600px it stays at the top of the scrolling area, so searching and filtering are always within reach of a long list; a phone keeps its screen for the list. */}
      <div
        role="search"
        className="-mx-4 flex flex-col gap-3 bg-surface-container-lowest px-4 py-2 m3-medium:sticky m3-medium:top-0 m3-medium:z-sticky m3-medium:-mx-6 m3-medium:flex-row m3-medium:items-start m3-medium:px-6"
        data-testid="customers-toolbar"
      >
        <div className="min-w-0 flex-1 m3-medium:max-w-md">
          <EntSearch
            label={t('platform.customers.searchLabel')}
            placeholder={t('platform.customers.searchPlaceholder')}
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
            width="100%"
            data-testid="customers-search"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 m3-medium:flex m3-medium:gap-3">
          <div className="m3-medium:w-44">
            <AppSelect
              label={t('platform.customers.filterPlan')}
              value={plan}
              onChange={(value) => update({ plan: value, page: '' })}
              options={[{ value: '', label: t('platform.customers.allPlans') }, ...PLANS.map((p) => ({ value: p, label: t(`platform.plan.${p}`) }))]}
              data-testid="filter-plan"
            />
          </div>
          <div className="m3-medium:w-52">
            <AppSelect
              label={t('platform.customers.filterStatus')}
              value={status}
              onChange={(value) => update({ status: value, page: '' })}
              options={[{ value: '', label: t('platform.customers.allStatuses') }, ...STATUSES.map((s) => ({ value: s, label: t(`platform.status.${s}`) }))]}
              data-testid="filter-status"
            />
          </div>
        </div>
      </div>

      {!data ? (
        <PageState failed={error !== null} onRetry={reload} />
      ) : (
        <div className="flex flex-col gap-4" aria-busy={loading} data-testid="customers-results">
          {error ? <ErrorNote>{platformErrorText(t, error)}</ErrorNote> : null}
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
            <p role="status" className="m-0 text-m3-body-medium text-on-surface-variant" data-testid="customers-count">
              {total === 0 ? t('platform.customers.countNone') : rangeText}
            </p>
            {anyFilter ? (
              <EntButton variant="text" icon="filter_alt_off" onClick={clear} sx={{ minHeight: px44 }} data-testid="customers-clear">
                {t('platform.customers.clear')}
              </EntButton>
            ) : null}
          </div>

          {data.customers.length === 0 ? (
            anyFilter ? (
              <EmptyState
                icon="search_off"
                title={t('platform.customers.noMatchTitle')}
                body={t('platform.customers.noMatchBody')}
                action={
                  <EntButton variant="tonal" icon="filter_alt_off" onClick={clear} sx={BTN}>
                    {t('platform.customers.clear')}
                  </EntButton>
                }
                data-testid="customers-no-match"
              />
            ) : (
              <EmptyState
                icon="storefront"
                title={t('platform.customers.emptyTitle')}
                body={t('platform.customers.emptyBody')}
                action={
                  <LinkButton component={Link} href="/platform/customers/new" icon="person_add" sx={BTN}>
                    {t('platform.dashboard.addCustomer')}
                  </LinkButton>
                }
                data-testid="customers-empty"
              />
            )
          ) : (
            <div className={loading ? 'opacity-60' : ''}>{wide ? <CustomersTable rows={data.customers} /> : <CustomerCards rows={data.customers} />}</div>
          )}

          {pages > 1 ? (
            <nav aria-label={t('platform.customers.pagination')} className="flex flex-wrap items-center justify-between gap-3" data-testid="customers-pagination">
              <EntButton
                variant="outlined"
                icon="chevron_left"
                disabled={page <= 1}
                onClick={() => update({ page: page - 1 > 1 ? String(page - 1) : '' })}
                sx={BTN}
                data-testid="customers-prev"
              >
                {t('platform.customers.previous')}
              </EntButton>
              <span className="text-m3-body-medium text-on-surface-variant tabular-nums">{t('platform.customers.pageOf', { page: number(page), pages: number(pages) })}</span>
              <EntButton
                variant="outlined"
                trailingIcon="chevron_right"
                disabled={page >= pages}
                onClick={() => update({ page: String(page + 1) })}
                sx={BTN}
                data-testid="customers-next"
              >
                {t('platform.customers.next')}
              </EntButton>
            </nav>
          ) : null}
        </div>
      )}
    </AdminPage>
  );
}
