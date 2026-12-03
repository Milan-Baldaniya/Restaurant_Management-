'use client';

import * as React from 'react';
import { EntButton, EntDialog, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { cleanAlphanumericName, parseMobile10, parseOptionalEmail, resolveLoginId } from '@/lib/credentials';
import { platformErrorText } from '@/lib/platform/errors';
import { platform } from '@/lib/platform/service';
import type { CustomerDetail, CustomerTeamMember, LoginCredentials } from '@/lib/platform/types';
import { CredentialsDialog, ResetPasswordDialog, useSignInAddress, type Handover } from '@/components/ui/CredentialsCard';
import { Field } from '../fields';
import { BTN, EmptyState, ErrorNote, Panel, px44 } from '../ui';

interface LoginTarget {
  mobile: string;
  email: string;
  name: string;
}

/**
 * Makes an owner login for a mobile number (and optional email): a new person gets an account and an auto-generated password and is added
 * as an owner; an owner already on this team gets a new password; someone who already has an account elsewhere is simply added.
 * The password is handed on to the parent and shown once, in the next dialog.
 */
function OwnerLoginDialog({
  target,
  customer,
  onClose,
  onMade,
}: {
  target: LoginTarget | null;
  customer: CustomerDetail;
  onClose: () => void;
  onMade: (result: { credentials: LoginCredentials | null }, loginId: string, name: string) => void;
}) {
  const { t } = useLocale();
  const [mobile, setMobile] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [name, setName] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);
  const [attempted, setAttempted] = React.useState(false);

  // Each time it opens it starts from the person it was opened for, with nothing said yet.
  React.useEffect(() => {
    if (!target) return;
    setMobile(target.mobile);
    setEmail(target.email);
    setName(target.name);
    setProblem(null);
    setAttempted(false);
  }, [target]);

  const mobile10 = parseMobile10(mobile);
  const mobileProblem = !mobile.trim() ? t('platform.errors.mobileRequired') : !mobile10 ? t('platform.errors.mobileInvalid') : undefined;
  const emailCheck = parseOptionalEmail(email);
  const emailProblem = !emailCheck.ok ? t('signIn.emailInvalid') : undefined;
  const matchedMember = customer.team.find(
    (m) => (mobile10 && m.mobile === mobile10) || (emailCheck.ok && emailCheck.email && m.email?.toLowerCase() === emailCheck.email),
  );
  const existingOnTeam = Boolean(matchedMember);
  const nameProblem = !name.trim() && !existingOnTeam
    ? t('platform.errors.ownerNameRequired')
    : name.trim() && !cleanAlphanumericName(name)
      ? t('platform.errors.nameInvalid')
      : undefined;

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setAttempted(true);
    if (mobileProblem || emailProblem || nameProblem || !mobile10 || !emailCheck.ok) return;
    setBusy(true);
    setProblem(null);
    try {
      const result = await platform.ownerCredentials(customer.id, {
        mobile: mobile10,
        email: emailCheck.email,
        name: name.trim() || undefined,
      });
      onMade(result, result.credentials?.loginId ?? resolveLoginId(emailCheck.email, mobile10), name.trim() || matchedMember?.name || '');
    } catch (error) {
      setProblem(platformErrorText(t, error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <EntDialog
      open={target !== null}
      title={t('credentials.customerTeam.title')}
      onClose={onClose}
      actions={
        <>
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }}>
            {t('platform.common.cancel')}
          </EntButton>
          <EntButton type="submit" form="owner-login-form" loading={busy} sx={{ minHeight: px44 }} data-testid="owner-login-create">
            {t('credentials.customerTeam.submit')}
          </EntButton>
        </>
      }
      data-testid="owner-login-dialog"
    >
      <form id="owner-login-form" noValidate onSubmit={create} className="flex flex-col gap-4 pt-2">
        <p className="m-0">{t('credentials.customerTeam.lead', { name: customer.name })}</p>
        <Field id="login-mobile" label={t('credentials.customerTeam.mobileLabel')} value={mobile} onChange={setMobile} error={attempted ? mobileProblem : undefined} type="tel" inputMode="tel" max={40} required icon="call" autoComplete="off" />
        <Field id="login-email" label={t('credentials.customerTeam.emailLabel')} value={email} onChange={setEmail} error={attempted ? emailProblem : undefined} type="email" max={200} icon="mail" autoComplete="off" />
        <Field id="login-name" label={t('credentials.customerTeam.nameLabel')} value={name} onChange={setName} error={attempted ? nameProblem : undefined} max={80} required={!existingOnTeam} hint={t('credentials.customerTeam.nameHint')} autoComplete="off" />
        {problem ? <ErrorNote data-testid="owner-login-error">{problem}</ErrorNote> : null}
      </form>
    </EntDialog>
  );
}

function MemberRow({ member, last, onReset }: { member: CustomerTeamMember; last: boolean; onReset: (member: CustomerTeamMember) => void }) {
  const { t } = useLocale();
  return (
    <li data-testid={`member-${member.loginId}`} className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 ${last ? '' : 'border-b border-outline-variant'}`}>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="m-0 text-m3-title-small">{member.name}</p>
        {member.email ? <p className="m-0 break-all text-m3-body-medium text-on-surface-variant">{member.email}</p> : null}
        {member.mobile ? <p className="m-0 break-all text-m3-body-medium text-on-surface-variant">{member.mobile}</p> : null}
        {!member.email && !member.mobile ? <p className="m-0 break-all text-m3-body-medium text-on-surface-variant">{member.loginId}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-m3-sm bg-surface-container-highest px-2 py-1 text-m3-label-medium text-on-surface">{t(`adminVenue.staff.roles.${member.role}`)}</span>
        <span
          className={`inline-flex items-center gap-1 rounded-m3-sm px-2 py-1 text-m3-label-medium ${member.isActive ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container-highest text-on-surface'}`}
        >
          <EntIcon name={member.isActive ? 'check_circle' : 'block'} size={18} />
          {member.isActive ? t('platform.team.active') : t('platform.team.inactive')}
        </span>
        {member.isActive ? (
          <EntButton variant="text" icon="lock_reset" onClick={() => onReset(member)} aria-label={t('credentials.reset.actionFor', { name: member.name })} sx={BTN} data-testid="member-reset">
            {t('credentials.reset.action')}
          </EntButton>
        ) : null}
      </div>
    </li>
  );
}

/** The restaurant's people (owners and staff) as the company sees them, the way to give a customer an owner login, and to reset anyone's password. */
export function TeamSection({ customer, onReload }: { customer: CustomerDetail; onReload: () => void }) {
  const { t, number } = useLocale();
  const signInUrl = useSignInAddress('/admin/login');
  const [target, setTarget] = React.useState<LoginTarget | null>(null);
  const [resetting, setResetting] = React.useState<CustomerTeamMember | null>(null);
  const [resetBusy, setResetBusy] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);
  // The login being handed over. It stays set while the dialog fades out, so the words do not blank before it is gone.
  const [handover, setHandover] = React.useState<Handover | null>(null);
  const [handing, setHanding] = React.useState(false);
  const firstOwner = customer.team.find((m) => m.role === 'owner' && m.isActive);
  const hasOwner = customer.team.some((m) => m.role === 'owner' && m.isActive);

  const openFor = () =>
    setTarget({
      mobile: firstOwner ? '' : (customer.account.contactPhone ?? ''),
      email: firstOwner ? '' : (customer.account.contactEmail ?? ''),
      name: firstOwner ? '' : (customer.account.contactName ?? ''),
    });

  const hand = (next: Handover) => {
    setHandover(next);
    setHanding(true);
  };

  const made = (result: { credentials: LoginCredentials | null }, loginId: string, name: string) => {
    setTarget(null);
    setProblem(null);
    hand({ kind: 'invite', name, email: loginId, credentials: result.credentials });
    onReload();
  };

  const reset = async () => {
    if (!resetting || resetBusy) return;
    setResetBusy(true);
    try {
      const result = await platform.resetMemberPassword(customer.id, {
        email: resetting.email,
        mobile: resetting.mobile,
        loginId: resetting.loginId,
      });
      hand({ kind: 'reset', name: resetting.name, email: result.credentials?.loginId ?? resetting.loginId, credentials: result.credentials });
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
      <Panel
        title={t('platform.team.title')}
        note={t('platform.team.note', { count: number(customer.team.length) })}
        data-testid="team-panel"
        actions={
          <EntButton variant={hasOwner ? 'tonal' : 'filled'} icon="key" onClick={openFor} sx={BTN} data-testid="create-owner-login">
            {t('credentials.customerTeam.create')}
          </EntButton>
        }
      >
        {problem ? <ErrorNote data-testid="team-error">{problem}</ErrorNote> : null}
        {customer.team.length === 0 ? (
          <EmptyState icon="person_off" title={t('platform.team.emptyTitle')} body={t('credentials.customerTeam.emptyBody')} data-testid="team-empty" />
        ) : (
          <>
            {hasOwner ? null : <ErrorNote data-testid="no-owner">{t('credentials.customerTeam.noOwner')}</ErrorNote>}
            <ul aria-label={t('platform.team.title')} className="m-0 flex list-none flex-col p-0" data-testid="team-list">
              {customer.team.map((member, index) => (
                <MemberRow key={member.userId ?? member.loginId} member={member} last={index === customer.team.length - 1} onReset={setResetting} />
              ))}
            </ul>
          </>
        )}
      </Panel>

      <OwnerLoginDialog target={target} customer={customer} onClose={() => setTarget(null)} onMade={made} />
      <ResetPasswordDialog open={resetting !== null} name={resetting?.name ?? ''} busy={resetBusy} onConfirm={() => void reset()} onClose={() => setResetting(null)} />
      <CredentialsDialog open={handing} handover={handover} businessName={customer.name} signInUrl={signInUrl} onClose={() => setHanding(false)} />
    </>
  );
}
