'use client';

import * as React from 'react';
import Link from 'next/link';
import { EntButton } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { platformErrorText } from '@/lib/platform/errors';
import { platform } from '@/lib/platform/service';
import type { CustomerDetail, CustomerTeamMember } from '@/lib/platform/types';
import { StatCard } from '@/components/admin/venue/StatCard';
import { CredentialsDialog, ResetPasswordDialog, useSignInAddress, type Handover } from '@/components/ui/CredentialsCard';
import { useSourceLabel } from '../fields';
import { GuestLinkCard } from '../ShareBlocks';
import { BTN, ErrorNote, LinkButton, Panel, useRelativeDate } from '../ui';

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
  const signInUrl = useSignInAddress('/admin/login');
  const { stats, account } = customer;
  const none = t('platform.detail.notGiven');
  const lastOrder = stats.lastOrderAt;
  const owners = customer.team.filter((m) => m.role === 'owner' && m.isActive);
  const [resetting, setResetting] = React.useState<CustomerTeamMember | null>(null);
  const [resetBusy, setResetBusy] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);
  const [handover, setHandover] = React.useState<Handover | null>(null);
  const [handing, setHanding] = React.useState(false);

  const reset = async () => {
    if (!resetting || resetBusy) return;
    setResetBusy(true);
    try {
      const result = await platform.resetMemberPassword(customer.id, {
        email: resetting.email,
        mobile: resetting.mobile,
        loginId: resetting.loginId,
      });
      setHandover({ kind: 'reset', name: resetting.name, email: result.credentials?.loginId ?? resetting.loginId, credentials: result.credentials });
      setHanding(true);
      setProblem(null);
    } catch (error) {
      setProblem(platformErrorText(t, error));
    } finally {
      setResetBusy(false);
      setResetting(null);
    }
  };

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

      <Panel
        title={t('credentials.customerTeam.ownerCredentialsTitle')}
        note={t('credentials.customerTeam.ownerCredentialsNote')}
        data-testid="overview-owner-credentials"
        actions={
          owners.length === 0 ? (
            <LinkButton component={Link} href={`/platform/customers/${customer.id}?section=team`} icon="key" sx={BTN} data-testid="overview-create-owner-login">
              {t('credentials.customerTeam.create')}
            </LinkButton>
          ) : undefined
        }
      >
        {problem ? <ErrorNote data-testid="overview-owner-error">{problem}</ErrorNote> : null}
        {owners.length === 0 ? (
          <ErrorNote data-testid="overview-no-owner">{t('credentials.customerTeam.noOwner')}</ErrorNote>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0" data-testid="overview-owner-list">
            {owners.map((owner, index) => (
              <li
                key={owner.userId ?? owner.loginId}
                data-testid={`overview-owner-${owner.loginId}`}
                className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 ${index === owners.length - 1 ? '' : 'border-b border-outline-variant'}`}
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="m-0 text-m3-title-small">{owner.name}</p>
                  <p className="m-0 break-all font-mono text-m3-body-medium text-on-surface" data-testid="overview-owner-login-id">
                    {t('credentials.card.idLabel')}: {owner.loginId || owner.email || owner.mobile}
                  </p>
                  {owner.mobile ? <p className="m-0 break-all text-m3-body-small text-on-surface-variant">{t('credentials.card.mobileLabel')}: {owner.mobile}</p> : null}
                  {owner.email && owner.email !== owner.loginId ? <p className="m-0 break-all text-m3-body-small text-on-surface-variant">{owner.email}</p> : null}
                </div>
                <EntButton
                  variant="tonal"
                  icon="lock_reset"
                  onClick={() => setResetting(owner)}
                  aria-label={t('credentials.reset.actionFor', { name: owner.name })}
                  sx={BTN}
                  data-testid="overview-owner-reset"
                >
                  {t('credentials.customerTeam.resetAndView')}
                </EntButton>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <ResetPasswordDialog open={resetting !== null} name={resetting?.name ?? ''} busy={resetBusy} onConfirm={() => void reset()} onClose={() => setResetting(null)} />
      <CredentialsDialog open={handing} handover={handover} businessName={customer.name} signInUrl={signInUrl} onClose={() => setHanding(false)} />
    </>
  );
}
