'use client';

import * as React from 'react';
import { EntButton, EntDialog, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { platformErrorText } from '@/lib/platform/errors';
import { platform } from '@/lib/platform/service';
import type { CompanyPerson, CompanyRole } from '@/lib/platform/types';
import { AdminPage } from '@/components/admin/AdminPage';
import { PageState } from '@/components/admin/venue/PageState';
import { AppSelect } from '@/components/ui/AppSelect';
import { CredentialsDialog, ResetPasswordDialog, useSignInAddress, type Handover } from '@/components/ui/CredentialsCard';
import { Field } from './fields';
import { usePlatform } from './PlatformProvider';
import { usePlatformData } from './usePlatformData';
import { BTN, ErrorNote, px44 } from './ui';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COMPANY_ROLES: CompanyRole[] = ['support', 'owner'];

/** Adds one of the company's own people: their email is their ID, and they are given a temporary password to sign in to this portal. */
function AddMemberDialog({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: (input: { name: string; email: string }, credentials: { email: string; password: string } | null) => void }) {
  const { t } = useLocale();
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [role, setRole] = React.useState<CompanyRole>('support');
  const [busy, setBusy] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);
  const [attempted, setAttempted] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setName('');
    setEmail('');
    setRole('support');
    setProblem(null);
    setAttempted(false);
  }, [open]);

  const nameProblem = name.trim() ? undefined : t('credentials.companyTeam.nameRequired');
  const emailProblem = !email.trim() ? t('signIn.emailRequired') : !EMAIL_PATTERN.test(email.trim()) ? t('signIn.emailInvalid') : undefined;

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setAttempted(true);
    if (nameProblem || emailProblem) return;
    setBusy(true);
    setProblem(null);
    try {
      const result = await platform.addTeamMember({ email: email.trim(), name: name.trim(), role });
      onAdded({ name: name.trim(), email: email.trim().toLowerCase() }, result.credentials);
    } catch (error) {
      setProblem(platformErrorText(t, error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <EntDialog
      open={open}
      title={t('credentials.companyTeam.title')}
      onClose={onClose}
      actions={
        <>
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }}>
            {t('platform.common.cancel')}
          </EntButton>
          <EntButton type="submit" form="company-add-form" loading={busy} sx={{ minHeight: px44 }} data-testid="company-add-submit">
            {t('credentials.companyTeam.submit')}
          </EntButton>
        </>
      }
      data-testid="company-add-dialog"
    >
      <form id="company-add-form" noValidate onSubmit={create} className="flex flex-col gap-4 pt-2">
        <p className="m-0">{t('credentials.companyTeam.lead')}</p>
        <Field id="company-name" label={t('credentials.companyTeam.nameLabel')} value={name} onChange={setName} error={attempted ? nameProblem : undefined} max={80} required autoComplete="off" />
        <Field id="company-email" label={t('credentials.companyTeam.emailLabel')} value={email} onChange={setEmail} error={attempted ? emailProblem : undefined} type="email" max={200} required icon="mail" autoComplete="off" />
        <AppSelect
          label={t('credentials.companyTeam.roleLabel')}
          value={role}
          onChange={(value) => setRole(value as CompanyRole)}
          options={COMPANY_ROLES.map((r) => ({ value: r, label: t(`platform.team.roles.${r}`) }))}
          data-testid="company-role"
        />
        {problem ? <ErrorNote data-testid="company-add-error">{problem}</ErrorNote> : null}
      </form>
    </EntDialog>
  );
}

/** The company's own people: who can sign in to this portal, and as what. Company owners add people and reset their passwords here. */
export function PlatformTeamPage() {
  const { t } = useLocale();
  const { who } = usePlatform();
  const { data, error, reload } = usePlatformData(() => platform.team(), 'team');
  const signInUrl = useSignInAddress('/platform/login');
  const isOwner = who.role === 'owner';
  const [adding, setAdding] = React.useState(false);
  const [resetting, setResetting] = React.useState<CompanyPerson | null>(null);
  const [resetBusy, setResetBusy] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);
  // The login being handed over. It stays set while the dialog fades out, so the words do not blank before it is gone.
  const [handover, setHandover] = React.useState<Handover | null>(null);
  const [handing, setHanding] = React.useState(false);

  if (!data) {
    return (
      <AdminPage>
        <PageState failed={error !== null} onRetry={reload} />
      </AdminPage>
    );
  }

  const hand = (next: Handover) => {
    setHandover(next);
    setHanding(true);
  };

  const reset = async () => {
    if (!resetting || resetBusy) return;
    setResetBusy(true);
    try {
      const result = await platform.resetTeamPassword(resetting.userId);
      hand({ kind: 'reset', name: resetting.name?.trim() || resetting.email.split('@')[0], email: resetting.email, credentials: result.credentials });
      setProblem(null);
    } catch (failure) {
      setProblem(platformErrorText(t, failure));
    } finally {
      setResetBusy(false);
      setResetting(null);
    }
  };

  const person = (p: CompanyPerson) => {
    const name = p.name?.trim() || p.email.split('@')[0];
    const you = p.email.toLowerCase() === who.email.toLowerCase();
    return (
      <li key={p.userId} data-testid={`person-${p.email}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-outline-variant py-3 last:border-b-0">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-m3-full bg-primary-container text-m3-label-large font-medium text-on-primary-container">
            {Array.from(name)[0]?.toLocaleUpperCase()}
          </span>
          <div className="flex min-w-0 flex-col">
            <p className="m-0 flex flex-wrap items-center gap-2 text-m3-title-small">
              {name}
              {you ? <span className="rounded-m3-sm bg-secondary-container px-2 py-0.5 text-m3-label-medium text-on-secondary-container">{t('platform.team.you')}</span> : null}
            </p>
            <p className="m-0 break-all text-m3-body-medium text-on-surface-variant">{p.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-m3-sm bg-surface-container-highest px-2 py-1 text-m3-label-medium text-on-surface">
            <EntIcon name={p.role === 'owner' ? 'workspace_premium' : 'support_agent'} size={18} />
            {t(`platform.team.roles.${p.role}`)}
          </span>
          {isOwner && !you ? (
            <EntButton variant="text" icon="lock_reset" onClick={() => setResetting(p)} aria-label={t('credentials.reset.actionFor', { name })} sx={BTN} data-testid="person-reset">
              {t('credentials.reset.action')}
            </EntButton>
          ) : null}
        </div>
      </li>
    );
  };

  return (
    <AdminPage
      description={t('platform.team.pageDescription')}
      actions={
        isOwner ? (
          <EntButton icon="person_add" onClick={() => setAdding(true)} sx={BTN} data-testid="company-add">
            {t('credentials.companyTeam.add')}
          </EntButton>
        ) : undefined
      }
    >
      {problem ? <ErrorNote data-testid="company-team-error">{problem}</ErrorNote> : null}
      <section aria-label={t('platform.team.pageTitle')} className="rounded-m3-lg border border-outline-variant bg-surface-container-low px-4 m3-medium:px-5" data-testid="company-team">
        <ul className="m-0 flex list-none flex-col p-0">{data.map(person)}</ul>
      </section>
      {isOwner ? null : (
        <p className="m-0 flex max-w-2xl items-start gap-2 text-m3-body-medium text-on-surface-variant">
          <EntIcon name="info" size={20} className="mt-0.5 shrink-0" />
          {t('credentials.companyTeam.readOnly')}
        </p>
      )}

      <AddMemberDialog
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={(added, credentials) => {
          setAdding(false);
          setProblem(null);
          hand({ kind: 'invite', name: added.name, email: added.email, credentials });
          reload();
        }}
      />
      <ResetPasswordDialog open={resetting !== null} name={resetting?.name?.trim() || resetting?.email.split('@')[0] || ''} busy={resetBusy} onConfirm={() => void reset()} onClose={() => setResetting(null)} />
      <CredentialsDialog open={handing} handover={handover} businessName={t('platform.shell.subtitle')} signInUrl={signInUrl} onClose={() => setHanding(false)} />
    </AdminPage>
  );
}
