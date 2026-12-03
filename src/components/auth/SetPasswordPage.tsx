'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { displayLoginFromUser, getStaffSession } from '@/lib/services/auth';
import { staffLanding } from '@/lib/staff-routes';
import { supabase } from '@/lib/supabase/client';
import { FoodLoader } from '@/components/ui/FoodLoader';
import { PasswordField } from '@/components/ui/PasswordField';
import styles from '@/components/hub/hub.module.css';
import { AuthFrame, type AuthAudience } from './AuthFrame';
import { PasswordChecklist } from './PasswordChecklist';
import { MIN_PASSWORD_LENGTH as MIN_LENGTH, classifyPasswordError, type PasswordFailure } from './passwordErrors';

const px44 = (theme: any) => theme.spacing(11);

type Failure = PasswordFailure | 'notStaff';

const FAILURE_KEY = {
  weak: 'adminVenue.setPassword.errorWeak',
  same: 'adminVenue.setPassword.errorSame',
  expired: 'account.linkExpired',
  rate: 'account.change.errorRate',
  network: 'adminVenue.setPassword.errorNetwork',
  notStaff: 'adminVenue.setPassword.errorNotStaff',
  unknown: 'adminVenue.setPassword.errorUnknown',
} as const satisfies Record<Failure, string>;

const WHERE = {
  restaurant: { signIn: '/admin/login' },
  company: { signIn: '/platform/login' },
} as const satisfies Record<AuthAudience, { signIn: string }>;

/**
 * Where an invite, a sign-in link, a reset link or a first sign-in with a temporary password ends: the person has a session already
 * and this is the one thing they do with it, choose a password. After that they go where their role belongs (a restaurant's staff to
 * their landing page, the company's people to the portal). With no session there is nothing to set a password for, and they are sent
 * to the sign-in page. `?first=1` is the first sign-in with a temporary password and says so in its words.
 */
export function SetPasswordPage({ audience = 'restaurant' }: { audience?: AuthAudience }) {
  const router = useRouter();
  const { t } = useLocale();
  const where = WHERE[audience];
  const [stage, setStage] = React.useState<'checking' | 'ready'>('checking');
  const [first, setFirst] = React.useState(false);
  const [email, setEmail] = React.useState<string | null>(null);
  const [password, setPassword] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [submitted, setSubmitted] = React.useState(false);
  const [failure, setFailure] = React.useState<Failure | null>(null);
  const [saving, setSaving] = React.useState(false);
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => {
    let cancelled = false;
    setFirst(new URLSearchParams(window.location.search).get('first') === '1');
    const toSignIn = () => router.replace(`${where.signIn}?error=link`);
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return;
        if (!data.session) return toSignIn();
        setEmail(displayLoginFromUser(data.session.user) || null);
        setStage('ready');
      })
      .catch(() => {
        if (!cancelled) toSignIn();
      });
    return () => {
      cancelled = true;
    };
  }, [router, where.signIn]);

  const lengthMet = password.length >= MIN_LENGTH;
  const matchMet = confirm.length > 0 && password === confirm;
  const passwordError = submitted && !lengthMet ? t('adminVenue.setPassword.tooShort', { min: MIN_LENGTH }) : undefined;
  const confirmError = submitted && !matchMet ? (confirm ? t('adminVenue.setPassword.mismatch') : t('adminVenue.setPassword.confirmRequired')) : undefined;

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setFailure(null);
    setSubmitted(true);
    if (!lengthMet || !matchMet) {
      formRef.current?.querySelector<HTMLInputElement>(!lengthMet ? 'input[name="new-password"]' : 'input[name="confirm-password"]')?.focus();
      return;
    }

    setSaving(true);
    // Choosing a password ends the temporary one: the marker that sent the person here is cleared in the same step.
    const { error } = await supabase.auth.updateUser({ password, data: { must_change_password: false } });
    if (error) {
      setFailure(classifyPasswordError(error));
      setSaving(false);
      return;
    }
    if (audience === 'company') return router.replace('/platform');
    // The role decides the landing page; a person who belongs to no restaurant (deactivated since the link was made) has nowhere to go.
    const session = await getStaffSession();
    if (!session) {
      setFailure('notStaff');
      setSaving(false);
      return;
    }
    router.replace(staffLanding(session.role));
  };

  return (
    <AuthFrame audience={audience}>
      {stage === 'checking' ? (
        <FoodLoader fullScreen={false} text={t('adminVenue.setPassword.checking')} />
      ) : (
        <form
          ref={formRef}
          noValidate
          method="post"
          onSubmit={onSubmit}
          aria-labelledby="set-password-title"
          data-testid="set-password-form"
          data-first={first}
          className={`${styles.enter} flex w-full max-w-[26rem] flex-col gap-6`}
        >
          <div className="flex flex-col gap-2">
            <h1 id="set-password-title" className="m-0 text-m3-headline-small m3-medium:text-m3-headline-medium">
              {first ? t('account.first.title') : t('adminVenue.setPassword.title')}
            </h1>
            <p className="m-0 text-m3-body-large text-on-surface-variant" data-testid="set-password-lead">
              {first
                ? email
                  ? t('account.first.lead', { email })
                  : t('account.first.leadNoEmail')
                : email
                  ? t('adminVenue.setPassword.lead', { email })
                  : t('adminVenue.setPassword.leadNoEmail')}
            </p>
          </div>

          {failure ? (
            <div role="alert" data-testid="set-password-error" data-failure={failure} className="flex flex-col items-start gap-3 rounded-m3-md bg-error-container p-4 text-on-error-container">
              <div className="flex items-start gap-3">
                <EntIcon name="error" size={24} className="mt-0.5" />
                <p className="m-0 text-m3-body-large">{t(FAILURE_KEY[failure])}</p>
              </div>
              {failure === 'expired' || failure === 'notStaff' ? (
                <EntButton variant="text" onClick={() => router.replace(where.signIn)} sx={{ minHeight: px44 }} data-testid="set-password-to-sign-in">
                  {t('adminVenue.setPassword.toSignIn')}
                </EntButton>
              ) : null}
            </div>
          ) : null}

          <PasswordField
            name="new-password"
            id="new-password"
            label={t('adminVenue.setPassword.newPassword')}
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            error={!!passwordError}
            errorText={passwordError}
          />
          <PasswordField
            name="confirm-password"
            id="confirm-password"
            label={t('adminVenue.setPassword.confirmPassword')}
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
            error={!!confirmError}
            errorText={confirmError}
          />

          <PasswordChecklist
            label={t('adminVenue.setPassword.checksLabel')}
            items={[
              {
                testId: 'check-length',
                met: lengthMet,
                text: lengthMet ? t('adminVenue.setPassword.ruleLength', { min: MIN_LENGTH }) : t('adminVenue.setPassword.ruleLengthMore', { min: MIN_LENGTH, n: MIN_LENGTH - password.length }),
              },
              { testId: 'check-match', met: matchMet, text: matchMet ? t('adminVenue.setPassword.ruleMatch') : t('adminVenue.setPassword.ruleMatchTodo') },
            ]}
          />

          <EntButton
            type="submit"
            size="medium"
            fullWidth
            loading={saving}
            data-testid="set-password-submit"
            sx={{ height: 'auto', minHeight: (theme: any) => theme.spacing(14), whiteSpace: 'normal' }}
          >
            {saving ? t('adminVenue.setPassword.saving') : first ? t('account.first.submit') : t('adminVenue.setPassword.submit')}
          </EntButton>
        </form>
      )}
    </AuthFrame>
  );
}
