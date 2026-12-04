'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { EntButton, EntIcon, EntTextField } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { classifyLoginIdentifier } from '@/lib/credentials';
import { DEMO_EMAIL, DEMO_PASSWORD, demoLoginEnabled, signInStaff } from '@/lib/services/auth';
import { DEMO_MENU } from '@/lib/services/mock/demo-data';
import type { SignInFailure } from '@/lib/services/types';
import { safeNext, staffLanding } from '@/lib/staff-routes';
import { KitchenTicket, type TicketLine } from '@/components/restaurant/KitchenTicket';
import { LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { ThemeToggle } from '@/components/restaurant/ThemeToggle';
import { PasswordField } from '@/components/ui/PasswordField';
import { mustChoosePassword } from './firstSignIn';
import { Wordmark } from '@/components/ui/Wordmark';
import styles from '@/components/hub/hub.module.css';

const DISHES = new Map(DEMO_MENU.flatMap((category) => category.items).map((item) => [item.id, item]));

const FAILURE_KEY = {
  'invalid-credentials': 'signIn.errorInvalid',
  'not-staff': 'signIn.errorNotStaff',
  'rate-limited': 'signIn.errorRateLimited',
  network: 'signIn.errorNetwork',
  unknown: 'signIn.errorUnknown',
} as const satisfies Record<SignInFailure, string>;

type FieldErrors = { email?: string; password?: string };

export function SignInPage() {
  const router = useRouter();
  const { t, locale } = useLocale();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});
  const [failure, setFailure] = React.useState<SignInFailure | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  // /auth/confirm sends a used, expired or tampered one-time link here with ?error=link.
  const [linkExpired, setLinkExpired] = React.useState(false);
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => setLinkExpired(new URLSearchParams(window.location.search).get('error') === 'link'), []);

  const line = (id: string, quantity: number): TicketLine => {
    const dish = DISHES.get(id);
    return { id, quantity, dietary: dish?.dietary ?? null, name: dish ? resolveLocalizedText(dish.name, locale) : id };
  };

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
    const result = await signInStaff(email, password);
    if (!result.ok) {
      // Values stay as typed so a mistyped character can be fixed without retyping everything.
      setFailure(result.reason);
      setSubmitting(false);
      return;
    }
    // A temporary password (the one the account was handed over with) is changed first, whatever the person was going to open.
    if (await mustChoosePassword()) return router.replace('/admin/set-password?first=1');
    const next = safeNext(new URLSearchParams(window.location.search).get('next'));
    router.replace(next ?? staffLanding(result.session.role));
  };

  const fillDemo = () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setFieldErrors({});
    setFailure(null);
  };

  return (
    <div className="min-h-dvh bg-surface text-on-surface m3-expanded:grid m3-expanded:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <aside className="m-4 hidden flex-col justify-between gap-10 rounded-m3-xl bg-surface-container p-10 m3-expanded:flex">
        <Wordmark height={64} priority />
        <div className="mx-auto flex w-full max-w-sm flex-col gap-8">
          <KitchenTicket
            tableLabel={t('ticket.table', { n: 3 })}
            orderNumber="1042"
            status="new"
            startSeconds={18}
            lines={[line('dal-makhani', 1), line('garlic-naan', 2), line('sweet-lassi', 2)]}
          />
          <p className="text-m3-headline-small">{t('signIn.panelTitle')}</p>
        </div>
        <p className="text-m3-body-small text-on-surface-variant">{t('hub.demoNote')}</p>
      </aside>

      <div className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 m3-medium:px-6">
          <div className="mr-auto m3-expanded:hidden">
            <Wordmark />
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
          <form method="post"
            ref={formRef}
            noValidate
            onSubmit={onSubmit}
            aria-labelledby="signin-title"
            data-testid="sign-in-form"
            className={`${styles.enter} flex w-full max-w-[26rem] flex-col gap-6`}
          >
            <div className="flex flex-col gap-2">
              <h1 id="signin-title" className="text-m3-headline-small m3-medium:text-m3-headline-medium">
                {t('signIn.title')}
              </h1>
              <p className="text-m3-body-large text-on-surface-variant">{t('signIn.lead')}</p>
            </div>

            {linkExpired && !failure ? (
              <div role="alert" data-testid="sign-in-link-error" className="flex items-start gap-3 rounded-m3-md bg-error-container p-4 text-on-error-container">
                <EntIcon name="error" size={24} className="mt-0.5" />
                <p className="text-m3-body-large">{t('account.linkExpired')}</p>
              </div>
            ) : null}

            {failure ? (
              <div
                role="alert"
                data-testid="sign-in-error"
                className="flex items-start gap-3 rounded-m3-md bg-error-container p-4 text-on-error-container"
              >
                <EntIcon name="error" size={24} className="mt-0.5" />
                <p className="text-m3-body-large">{t(FAILURE_KEY[failure])}</p>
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
                href="/admin/forgot-password"
                data-testid="sign-in-forgot"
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
              data-testid="sign-in-submit"
              sx={{ height: 'auto', minHeight: (theme: any) => theme.spacing(14), whiteSpace: 'normal' }}
            >
              {submitting ? t('signIn.submitting') : t('signIn.submit')}
            </EntButton>

            {demoLoginEnabled() ? (
              <EntButton
                type="button"
                variant="text"
                icon="person"
                onClick={fillDemo}
                data-testid="sign-in-demo"
                sx={{ alignSelf: 'flex-start', height: 'auto', minHeight: (theme: any) => theme.spacing(11), whiteSpace: 'normal' }}
              >
                {t('signIn.fillDemo')}
              </EntButton>
            ) : null}
          </form>
        </main>
      </div>
    </div>
  );
}
