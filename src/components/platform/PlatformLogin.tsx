'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { EntButton, EntIcon, EntTextField } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { classifyLoginIdentifier } from '@/lib/credentials';
import { signInCompany, type CompanySignInFailure } from '@/lib/platform/auth';
import { safeNext } from '@/lib/staff-routes';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { ThemeToggle } from '@/components/restaurant/ThemeToggle';
import { PasswordField } from '@/components/ui/PasswordField';
import { mustChoosePassword } from '@/components/auth/firstSignIn';
import styles from '@/components/hub/hub.module.css';

const FAILURE_KEY = {
  'invalid-credentials': 'signIn.errorInvalid',
  'not-company-staff': 'platform.login.errorNotStaff',
  'rate-limited': 'signIn.errorRateLimited',
  network: 'signIn.errorNetwork',
  unknown: 'signIn.errorUnknown',
} as const satisfies Record<CompanySignInFailure, string>;

type FieldErrors = { email?: string; password?: string };

/** Where a sign-in may send the person: a page of the portal, never anywhere else. */
function portalNext(raw: string | null): string {
  const next = safeNext(raw);
  return next && (next === '/platform' || next.startsWith('/platform/')) && !next.startsWith('/platform/login') ? next : '/platform';
}

/** The company's logo, and beside it, quietly, which of the company's places this is. */
export function Brand() {
  const { t } = useLocale();
  return (
    <div className="flex min-h-11 items-center gap-3 text-on-surface">
      <BrandLogo height={48} priority />
      <span className="border-l border-outline-variant pl-3 text-m3-title-small text-on-surface-variant">{t('platform.shell.brand')}</span>
    </div>
  );
}

/** The two packages as the company sells them: facts only, ruled like a register. */
function Packages() {
  const { t } = useLocale();
  return (
    <dl className="m-0 flex flex-col rounded-m3-lg border border-outline-variant bg-surface-container-low" data-testid="login-packages">
      {(['free', 'pro'] as const).map((plan, index) => (
        <div key={plan} className={`flex flex-col gap-1 p-5 ${index === 0 ? '' : 'border-t border-outline-variant'}`}>
          <dt className="flex items-center gap-2 text-m3-title-medium">
            <EntIcon name={plan === 'free' ? 'qr_code_2' : 'workspace_premium'} size={20} />
            {t(`platform.packages.${plan}.title`)}
          </dt>
          <dd className="m-0 text-m3-body-medium text-on-surface-variant">{t(`platform.packages.${plan}.summary`)}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Company sign-in. The same visual language as the restaurants' staff sign-in, with no demo account: company people sign in with their
 * own email and password through the same Supabase Auth, and anyone who is not company staff is signed straight back out and told so.
 */
export function PlatformLogin() {
  const router = useRouter();
  const { t } = useLocale();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});
  const [failure, setFailure] = React.useState<CompanySignInFailure | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  // /auth/confirm sends a used, expired or tampered one-time link here with ?error=link.
  const [linkExpired, setLinkExpired] = React.useState(false);
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => setLinkExpired(new URLSearchParams(window.location.search).get('error') === 'link'), []);

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    const trimmed = email.trim();
    if (!trimmed) errors.email = t('signIn.identifierRequired');
    else if (classifyLoginIdentifier(trimmed).kind === 'invalid') errors.email = t('signIn.identifierInvalid');
    if (!password) errors.password = t('signIn.passwordRequired');
    return errors;
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setFailure(null);
    setLinkExpired(false);

    const errors = validate();
    setFieldErrors(errors);
    if (errors.email || errors.password) {
      formRef.current?.querySelector<HTMLInputElement>(errors.email ? 'input[name="email"]' : 'input[name="password"]')?.focus();
      return;
    }

    setSubmitting(true);
    const result = await signInCompany(email, password);
    if (!result.ok) {
      // Values stay as typed so a mistyped character can be fixed without retyping everything.
      setFailure(result.reason);
      setSubmitting(false);
      return;
    }
    // A temporary password (the one the account was handed over with) is changed first, whatever the person was going to open.
    if (await mustChoosePassword()) return router.replace('/platform/set-password?first=1');
    router.replace(portalNext(new URLSearchParams(window.location.search).get('next')));
  };

  return (
    <div className="min-h-dvh bg-surface text-on-surface m3-expanded:grid m3-expanded:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <aside className="m-4 hidden flex-col justify-between gap-10 rounded-m3-xl bg-surface-container p-10 m3-expanded:flex">
        <Brand />
        <div className="mx-auto flex w-full max-w-sm flex-col gap-8">
          <Packages />
          <p className="m-0 text-m3-headline-small">{t('platform.login.panelTitle')}</p>
        </div>
        <p className="m-0 text-m3-body-small text-on-surface-variant">{t('platform.login.panelNote')}</p>
      </aside>

      <div className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 m3-medium:px-6">
          <div className="mr-auto m3-expanded:hidden">
            <Brand />
          </div>
          <div className="ml-auto hidden m3-medium:block">
            <LanguageSwitcher />
          </div>
          <ThemeToggle />
          <div className="w-full m3-medium:hidden">
            <LanguageSwitcher fullWidth />
          </div>
        </div>

        <main id="main" className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 m3-medium:px-6 m3-expanded:items-center m3-expanded:pt-0">
          <form
            ref={formRef}
            noValidate
            // A submit that beats the page loading must never put the password in the address bar: a form posts its fields in the body.
            method="POST"
            onSubmit={onSubmit}
            aria-labelledby="platform-signin-title"
            data-testid="platform-sign-in-form"
            className={`${styles.enter} flex w-full max-w-[26rem] flex-col gap-6`}
          >
            <div className="flex flex-col gap-2">
              <h1 id="platform-signin-title" className="m-0 text-m3-headline-small m3-medium:text-m3-headline-medium">
                {t('platform.login.title')}
              </h1>
              <p className="m-0 text-m3-body-large text-on-surface-variant">{t('platform.login.lead')}</p>
            </div>

            {linkExpired && !failure ? (
              <div role="alert" data-testid="platform-sign-in-link-error" className="flex items-start gap-3 rounded-m3-md bg-error-container p-4 text-on-error-container">
                <EntIcon name="error" size={24} className="mt-0.5" />
                <p className="m-0 text-m3-body-large">{t('account.linkExpired')}</p>
              </div>
            ) : null}

            {failure ? (
              <div role="alert" data-testid="platform-sign-in-error" className="flex items-start gap-3 rounded-m3-md bg-error-container p-4 text-on-error-container">
                <EntIcon name="error" size={24} className="mt-0.5" />
                <p className="m-0 text-m3-body-large">{t(FAILURE_KEY[failure])}</p>
              </div>
            ) : null}

            <EntTextField
              name="email"
              type="text"
              label={t('signIn.identifier')}
              value={email}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
              leadingIcon="mail"
              error={!!fieldErrors.email}
              errorText={fieldErrors.email}
              autoComplete="username"
            />
            <div className="flex flex-col gap-1">
              <PasswordField
                label={t('signIn.password')}
                value={password}
                onChange={setPassword}
                error={!!fieldErrors.password}
                errorText={fieldErrors.password}
              />
              <Link
                href="/platform/forgot-password"
                data-testid="platform-sign-in-forgot"
                className="md-state-layer inline-flex min-h-11 items-center self-start rounded-m3-full px-3 text-m3-label-large text-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
              >
                {t('account.forgot.link')}
              </Link>
            </div>

            <EntButton
              type="submit"
              size="medium"
              fullWidth
              loading={submitting}
              data-testid="platform-sign-in-submit"
              sx={{ height: 'auto', minHeight: (theme: any) => theme.spacing(14), whiteSpace: 'normal' }}
            >
              {submitting ? t('signIn.submitting') : t('signIn.submit')}
            </EntButton>

          </form>
        </main>
      </div>
    </div>
  );
}
