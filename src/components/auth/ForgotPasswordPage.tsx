'use client';

import * as React from 'react';
import Link from 'next/link';
import { EntButton, EntIcon, EntTextField } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { classifyLoginIdentifier } from '@/lib/credentials';
import { supabase } from '@/lib/supabase/client';
import { LinkButton } from '@/components/platform/ui';
import { AuthFrame, type AuthAudience } from './AuthFrame';
import { classifyResetError } from './passwordErrors';
import styles from '@/components/hub/hub.module.css';

const px44 = (theme: any) => theme.spacing(11);

const WHERE = {
  restaurant: { signIn: '/admin/login', setPassword: '/admin/set-password', noEmail: 'account.forgot.noEmailRestaurant' },
  company: { signIn: '/platform/login', setPassword: '/platform/set-password', noEmail: 'account.forgot.noEmailCompany' },
} as const satisfies Record<AuthAudience, { signIn: string; setPassword: string; noEmail: string }>;

type Failure = 'rate' | 'network';

/**
 * Forgot password, for the restaurants' staff and for the company's. Whatever email is typed, the answer is the same sentence, so
 * nobody can use this page to find out which emails have an account; only "you asked too often" and "no connection" say anything
 * different, and neither reveals an account. A 10-digit mobile number has no email to send a link to: it is never sent to Supabase and
 * is answered with a calm note about asking the administrator. Underneath, always, is the same way out: ask for a new temporary password.
 */
export function ForgotPasswordPage({ audience }: { audience: AuthAudience }) {
  const { t } = useLocale();
  const where = WHERE[audience];
  const [identifier, setIdentifier] = React.useState('');
  const [error, setError] = React.useState<string | undefined>();
  const [failure, setFailure] = React.useState<Failure | null>(null);
  const [sending, setSending] = React.useState(false);
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const [mobileOnly, setMobileOnly] = React.useState(false);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setFailure(null);
    const typed = classifyLoginIdentifier(identifier);
    if (!identifier.trim()) return setError(t('signIn.identifierRequired'));
    if (typed.kind === 'invalid') return setError(t('signIn.identifierInvalid'));
    setError(undefined);
    // A mobile number has no email behind it to send a link to: say so and say who can help. Nothing is sent or looked up.
    if (typed.kind === 'mobile') return setMobileOnly(true);
    const address = typed.value;

    setSending(true);
    const redirectTo = `${window.location.origin}/auth/confirm?next=${encodeURIComponent(where.setPassword)}`;
    const { error: sendError } = await supabase.auth.resetPasswordForEmail(address, { redirectTo });
    setSending(false);
    const kind = sendError ? classifyResetError(sendError) : null;
    if (kind === 'rate' || kind === 'network') return setFailure(kind);
    setSentTo(address);
  };

  const mobileNote = (
    <div key="mobile" role="status" className="flex items-start gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4" data-testid="forgot-mobile-only">
      <EntIcon name="support_agent" size={24} className="mt-0.5 shrink-0 text-on-surface-variant" />
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="m-0 text-m3-title-small">{t('account.forgot.mobileTitle')}</h2>
        <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('account.forgot.mobileBody')}</p>
        <p className="m-0 text-m3-body-medium text-on-surface-variant">{t(where.noEmail)}</p>
      </div>
    </div>
  );

  const noEmail = (
    <div key="no-email" className="flex items-start gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4" data-testid="forgot-no-email">
      <EntIcon name="support_agent" size={24} className="mt-0.5 shrink-0 text-on-surface-variant" />
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="m-0 text-m3-title-small">{t('account.forgot.noEmailTitle')}</h2>
        <p className="m-0 text-m3-body-medium text-on-surface-variant">{t(where.noEmail)}</p>
      </div>
    </div>
  );

  return (
    <AuthFrame audience={audience}>
      {sentTo ? (
        <div className={`${styles.enter} flex w-full max-w-[26rem] flex-col gap-6`} data-testid="forgot-done">
          <div className="flex flex-col gap-2">
            <h1 className="m-0 text-m3-headline-small m3-medium:text-m3-headline-medium">{t('account.forgot.doneTitle')}</h1>
            <p role="status" className="m-0 flex items-start gap-3 text-m3-body-large text-on-surface-variant">
              <EntIcon name="mail" size={24} className="mt-0.5 shrink-0" />
              <span>{t('account.forgot.doneBody', { email: sentTo })}</span>
            </p>
          </div>
          {noEmail}
          <div className="flex flex-wrap items-center gap-2">
            <LinkButton component={Link} href={where.signIn} icon="arrow_back" sx={{ minHeight: px44 }} data-testid="forgot-back">
              {t('account.forgot.back')}
            </LinkButton>
            <EntButton variant="text" onClick={() => setSentTo(null)} sx={{ minHeight: px44 }} data-testid="forgot-again">
              {t('account.forgot.again')}
            </EntButton>
          </div>
        </div>
      ) : (
        <form method="post" noValidate onSubmit={onSubmit} aria-labelledby="forgot-title" data-testid="forgot-form" className={`${styles.enter} flex w-full max-w-[26rem] flex-col gap-6`}>
          <div className="flex flex-col gap-2">
            <h1 id="forgot-title" className="m-0 text-m3-headline-small m3-medium:text-m3-headline-medium">
              {t('account.forgot.title')}
            </h1>
            <p className="m-0 text-m3-body-large text-on-surface-variant">{t('account.forgot.lead')}</p>
          </div>

          {failure ? (
            <div role="alert" data-testid="forgot-error" data-failure={failure} className="flex items-start gap-3 rounded-m3-md bg-error-container p-4 text-on-error-container">
              <EntIcon name="error" size={24} className="mt-0.5 shrink-0" />
              <p className="m-0 text-m3-body-large">{t(failure === 'rate' ? 'account.forgot.rateLimited' : 'account.forgot.errorNetwork')}</p>
            </div>
          ) : null}

          <EntTextField
            name="email"
            type="text"
            label={t('signIn.identifier')}
            value={identifier}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setIdentifier(e.target.value);
              setMobileOnly(false);
            }}
            leadingIcon="mail"
            error={!!error}
            errorText={error}
            autoComplete="username"
          />

          <EntButton type="submit" size="medium" fullWidth loading={sending} data-testid="forgot-submit" sx={{ height: 'auto', minHeight: (theme: any) => theme.spacing(14), whiteSpace: 'normal' }}>
            {sending ? t('account.forgot.sending') : t('account.forgot.submit')}
          </EntButton>

          {mobileOnly ? mobileNote : noEmail}

          <div>
            <LinkButton component={Link} href={where.signIn} variant="text" icon="arrow_back" sx={{ minHeight: px44 }} data-testid="forgot-back">
              {t('account.forgot.back')}
            </LinkButton>
          </div>
        </form>
      )}
    </AuthFrame>
  );
}
