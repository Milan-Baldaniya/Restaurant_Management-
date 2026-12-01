'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { platformErrorCode } from '@/lib/platform/errors';
import { platform } from '@/lib/platform/service';
import { guestPath } from '@/lib/platform/theme';
import { AdminPage } from '@/components/admin/AdminPage';
import { PageState } from '@/components/admin/venue/PageState';
import { CrmSection } from './detail/CrmSection';
import { OverviewSection } from './detail/OverviewSection';
import { PlanSection } from './detail/PlanSection';
import { TeamSection } from './detail/TeamSection';
import { BTN, EmptyState, LinkButton, PlanChip, StatusChip, useSiteOrigin } from './ui';
import { usePlatformData } from './usePlatformData';

const SECTIONS = [
  { key: 'overview', icon: 'dashboard' },
  { key: 'plan', icon: 'workspace_premium' },
  { key: 'crm', icon: 'note_alt' },
  { key: 'team', icon: 'groups' },
] as const;
type SectionKey = (typeof SECTIONS)[number]['key'];

const asSection = (value: string | null): SectionKey => (SECTIONS.some((s) => s.key === value) ? (value as SectionKey) : 'overview');

/**
 * One customer: who they are at the top, and four sections (overview, plan and modules, CRM, team) reachable from a navigation that
 * stays in view: a column beside the page from 840px, a scrolling row of links under it. The section is kept in the address, so a link to
 * "the team of this customer" can be shared and the back button moves between sections.
 */
export function CustomerDetailPage({ id }: { id: string }) {
  const { t } = useLocale();
  const pathname = usePathname();
  const section = asSection(useSearchParams().get('section'));
  const origin = useSiteOrigin();
  const navRef = React.useRef<HTMLUListElement>(null);
  const { data, error, reload, set } = usePlatformData(() => platform.customer(id), id);

  const loaded = data !== null;
  // On a phone the section links scroll sideways; the current one is brought into view (a link to the Team section lands on it).
  React.useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [section, loaded]);

  if (!data) {
    if (error && platformErrorCode(error) === 'not-found') {
      return (
        <AdminPage>
          <EmptyState
            icon="search_off"
            title={t('platform.detail.notFoundTitle')}
            body={t('platform.detail.notFoundBody')}
            action={
              <LinkButton component={Link} href="/platform/customers" icon="arrow_back" variant="tonal" sx={BTN}>
                {t('platform.detail.backToCustomers')}
              </LinkButton>
            }
            data-testid="customer-not-found"
          />
        </AdminPage>
      );
    }
    return (
      <AdminPage>
        <PageState failed={error !== null} onRetry={reload} />
      </AdminPage>
    );
  }

  const guestUrl = `${origin}${guestPath(data.slug)}`;
  const href = (key: SectionKey) => (key === 'overview' ? pathname : `${pathname}?section=${key}`);

  return (
    <AdminPage>
      <header className="flex flex-col gap-3" data-testid="customer-header">
        <Link
          href="/platform/customers"
          className="inline-flex min-h-11 w-fit items-center gap-1 rounded-m3-full pe-3 text-m3-label-large text-on-surface-variant no-underline hover:text-on-surface hover:no-underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
        >
          <EntIcon name="chevron_left" size={20} />
          {t('platform.detail.backToCustomers')}
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="m-0 break-words text-m3-headline-small m3-medium:text-m3-headline-medium" data-testid="customer-name">
              {data.name}
            </h2>
            <a
              href={guestUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="customer-guest-link"
              aria-label={t('platform.detail.openGuestPage', { slug: data.slug })}
              className="inline-flex min-h-11 w-fit items-center gap-2 break-all rounded-m3-sm font-mono text-m3-body-medium text-primary no-underline hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
            >
              {guestPath(data.slug)}
              <EntIcon name="open_in_new" size={18} className="shrink-0" />
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PlanChip plan={data.plan} />
            <StatusChip status={data.account.status} />
            {data.isActive ? null : (
              <span data-testid="switched-off" className="inline-flex items-center gap-1 rounded-m3-sm bg-error-container px-2 py-1 text-m3-label-medium text-on-error-container">
                <EntIcon name="block" size={18} />
                {t('platform.detail.switchedOff')}
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 m3-expanded:grid-cols-[13rem_minmax(0,1fr)] m3-expanded:items-start m3-expanded:gap-8">
        <nav
          aria-label={t('platform.detail.sectionsLabel')}
          className="sticky top-0 z-sticky -mx-4 bg-surface-container-lowest px-4 py-2 m3-medium:-mx-6 m3-medium:px-6 m3-expanded:top-6 m3-expanded:mx-0 m3-expanded:bg-transparent m3-expanded:p-0"
          data-testid="customer-sections"
        >
          <ul ref={navRef} className="no-scrollbar m-0 flex list-none gap-2 overflow-x-auto p-0 m3-expanded:flex-col m3-expanded:gap-1 m3-expanded:overflow-visible">
            {SECTIONS.map((s) => {
              const active = s.key === section;
              return (
                <li key={s.key} className="shrink-0">
                  <Link
                    href={href(s.key)}
                    replace
                    scroll={false}
                    aria-current={active ? 'page' : undefined}
                    data-testid={`section-${s.key}`}
                    className={`md-state-layer flex min-h-11 items-center gap-3 rounded-m3-full px-4 text-m3-label-large no-underline hover:no-underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary ${
                      active ? 'bg-secondary-container text-on-secondary-container hover:text-on-secondary-container' : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <EntIcon name={s.icon} size={20} fill={active ? 1 : 0} className="shrink-0" />
                    <span className="whitespace-nowrap m3-expanded:whitespace-normal">{t(`platform.detail.sections.${s.key}`)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-4" data-testid={`section-content-${section}`}>
          {section === 'overview' ? <OverviewSection customer={data} guestUrl={guestUrl} /> : null}
          {section === 'plan' ? <PlanSection customer={data} onChange={set} /> : null}
          {section === 'crm' ? <CrmSection customer={data} onChange={set} /> : null}
          {section === 'team' ? <TeamSection customer={data} onReload={reload} /> : null}
        </div>
      </div>
    </AdminPage>
  );
}
