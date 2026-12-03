'use client';

import * as React from 'react';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { supabase } from '@/lib/supabase/client';
import { SettingsCard } from '@/components/admin/venue/SettingsCard';
import { PasswordField } from '@/components/ui/PasswordField';
import { PasswordChecklist } from './PasswordChecklist';
import { MIN_PASSWORD_LENGTH, classifyPasswordError, type PasswordFailure } from './passwordErrors';

const FAILURE_KEY = {
  weak: 'account.change.errorWeak',
  same: 'account.change.errorSame',
  expired: 'account.change.errorExpired',
  rate: 'account.change.errorRate',
  network: 'account.change.errorNetwork',
  unknown: 'account.change.errorUnknown',
} as const satisfies Record<PasswordFailure, string>;

type Failure = PasswordFailure | 'wrongCurrent';

/**
 * Change the password of the signed-in person: the current one first (proved by signing in with it again, so a stranger at an
 * unlocked screen cannot change it), then a new one with live checks. A demo account has no real password, so it gets a note instead.
 * This is one of the few screens that talks to Supabase Auth directly, like the sign-in and choose-a-password pages.
 */
export function ChangePasswordCard({ email, isDemo = false }: { email: string; isDemo?: boolean }) {
  const { t } = useLocale();
  if (isDemo) {
    return <SettingsCard id="change-password-demo" icon="lock" title={t('account.change.demoTitle')} body={t('account.change.demoNote')} />;
  }
  return (
    <SettingsCard id="change-password-title" icon="lock" title={t('account.change.title')} body={t('account.change.body')}>
      <ChangePasswordForm email={email} />
    </SettingsCard>
  );
}

function ChangePasswordForm({ email }: { email: string }) {
  const { t } = useLocale();
  const [current, setCurrent] = React.useState('');
  const [next, setNext] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [submitted, setSubmitted] = React.useState(false);
  const [failure, setFailure] = React.useState<Failure | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const formRef = React.useRef<HTMLFormElement>(null);

  const lengthMet = next.length >= MIN_PASSWORD_LENGTH;
  const matchMet = confirm.length > 0 && next === confirm;
  const differentMet = next.length > 0 && current.length > 0 && next !== current;

  const currentError = submitted && !current ? t('account.change.currentRequired') : failure === 'wrongCurrent' ? t('account.change.errorWrongCurrent') : undefined;
  const nextError = submitted && !lengthMet ? t('account.change.tooShort', { min: MIN_PASSWORD_LENGTH }) : submitted && current && next === current ? t('account.change.sameAsCurrent') : undefined;
  const confirmError = submitted && !matchMet ? (confirm ? t('account.change.mismatch') : t('account.change.confirmRequired')) : undefined;

  const focus = (name: string) => formRef.current?.querySelector<HTMLInputElement>(`input[name="${name}"]`)?.focus();
  const edit = (set: (value: string) => void) => (value: string) => {
    set(value);
    setDone(false);
    if (failure === 'wrongCurrent') setFailure(null);
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setFailure(null);
    setDone(false);
    setSubmitted(true);
    if (!current) return focus('current-password');
    if (!lengthMet || !differentMet) return focus('new-password');
    if (!matchMet) return focus('confirm-new-password');

    setSaving(true);
    // Signing in again proves the person typing knows the current password; `/api/auth/login` resolves both email and 10-digit mobile.
    let verifyRes: Response;
    try {
      verifyRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: email.trim(), password: current }),
        credentials: 'same-origin',
      });
    } catch {
      setFailure('network');
      setSaving(false);
      return;
    }
    if (!verifyRes.ok) {
      const json = (await verifyRes.json().catch(() => null)) as { error?: string } | null;
      const reason: Failure =
        verifyRes.status === 429 || json?.error === 'rate-limited'
          ? 'rate'
          : verifyRes.status === 503 || json?.error === 'network'
            ? 'network'
            : verifyRes.status === 400 || verifyRes.status === 401 || json?.error === 'invalid-credentials'
              ? 'wrongCurrent'
              : 'unknown';
      setFailure(reason);
      setSaving(false);
      if (reason === 'wrongCurrent') focus('current-password');
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: next, data: { must_change_password: false } });
    if (error) {
      setFailure(classifyPasswordError(error));
      setSaving(false);
      return;
    }
    setCurrent('');
    setNext('');
    setConfirm('');
    setSubmitted(false);
    setSaving(false);
    setDone(true);
  };

  return (
    <form ref={formRef} noValidate method="post" onSubmit={onSubmit} aria-labelledby="change-password-title" data-testid="change-password-form" className="flex w-full max-w-md flex-col gap-4">
      {done ? (
        <div role="status" data-testid="change-password-success" className="flex items-start gap-3 rounded-m3-md bg-secondary-container p-4 text-on-secondary-container">
          <EntIcon name="check_circle" size={24} className="mt-0.5 shrink-0" />
          <p className="m-0 text-m3-body-large">{t('account.change.success')}</p>
        </div>
      ) : null}

      {failure && failure !== 'wrongCurrent' ? (
        <div role="alert" data-testid="change-password-error" data-failure={failure} className="flex items-start gap-3 rounded-m3-md bg-error-container p-4 text-on-error-container">
          <EntIcon name="error" size={24} className="mt-0.5 shrink-0" />
          <p className="m-0 text-m3-body-large">{t(FAILURE_KEY[failure])}</p>
        </div>
      ) : null}

      <Field name="current-password" label={t('account.change.current')} value={current} onChange={edit(setCurrent)} autoComplete="current-password" error={currentError} />
      <Field name="new-password" label={t('account.change.newPassword')} value={next} onChange={edit(setNext)} autoComplete="new-password" error={nextError} />
      <Field name="confirm-new-password" label={t('account.change.confirm')} value={confirm} onChange={edit(setConfirm)} autoComplete="new-password" error={confirmError} />

      <PasswordChecklist
        label={t('account.checks.label')}
        items={[
          {
            testId: 'check-length',
            met: lengthMet,
            text: lengthMet ? t('account.checks.length', { min: MIN_PASSWORD_LENGTH }) : t('account.checks.lengthMore', { min: MIN_PASSWORD_LENGTH, n: MIN_PASSWORD_LENGTH - next.length }),
          },
          { testId: 'check-match', met: matchMet, text: matchMet ? t('account.checks.match') : t('account.checks.matchTodo') },
          { testId: 'check-different', met: differentMet, text: differentMet ? t('account.checks.different') : t('account.checks.differentTodo') },
        ]}
      />

      <div>
        <EntButton type="submit" icon="lock_reset" loading={saving} data-testid="change-password-submit" sx={{ minHeight: (theme: any) => theme.spacing(11), height: 'auto', whiteSpace: 'normal' }}>
          {saving ? t('account.change.saving') : t('account.change.submit')}
        </EntButton>
      </div>
    </form>
  );
}

/** The shared password field (with its show/hide button), taking the error as one string. */
function Field({ error, ...rest }: { name: string; label: string; value: string; onChange: (value: string) => void; autoComplete: string; error?: string }) {
  return <PasswordField {...rest} id={`change-${rest.name}`} error={!!error} errorText={error} />;
}
