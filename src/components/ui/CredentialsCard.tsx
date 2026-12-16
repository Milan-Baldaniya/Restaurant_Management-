'use client';

import * as React from 'react';
import { EntButton, EntDialog, EntIcon, EntIconButton } from '@/design-system/ent';
import { LOCALES, LOCALE_META, useLocale, type Locale } from '@/i18n';
import { credentialsMessages } from '@/i18n/messages/modules/credentials';
import { AppSelect } from './AppSelect';
import { copyText } from '@/lib/clipboard';

const px44 = (theme: any) => theme.spacing(11);
const BTN = { minHeight: px44, height: 'auto', whiteSpace: 'normal' } as const;
const MASK = '•'.repeat(12);

const fill = (text: string, vars: Record<string, string>) => text.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);

/** The first words of the address, for greeting someone whose name we were not given. */
const localPart = (id: string) => (id.includes('@') ? (id.split('@')[0] ?? id) : id);

/**
 * Where people sign in, as the full address they can open from anywhere: the configured site, else the one this page is on. Empty until the
 * page is in the browser.
 */
export function useSignInAddress(path: '/admin/login' | '/platform/login'): string {
  const [address, setAddress] = React.useState('');
  React.useEffect(() => setAddress(`${(process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin).replace(/\/$/, '')}${path}`), [path]);
  return address;
}

export interface CredentialsCardProps {
  /** The ID: the email or 10-digit mobile number the person signs in with. */
  email: string;
  /** Normalized 10-digit mobile number when available. */
  mobile?: string | null;
  /** True when the user also has a real email address (distinct from synthetic mobile-only auth). */
  hasEmail?: boolean;
  /** The temporary password. Held in this component's state tree only: never written to the address, to storage or to a log. */
  password: string;
  /** Where they sign in: `<origin>/admin/login` for a restaurant, `<origin>/platform/login` for the company (see `useSignInAddress`). */
  signInUrl: string;
  /** The restaurant's or the company's name, for the message. */
  businessName: string;
  /** Who it is for, to greet them; the start of the address when not given. */
  recipientName?: string;
}

type CopyState = 'id' | 'password' | 'both' | 'manual' | null;

/**
 * An ID and a temporary password to hand to a person who will sign in at the normal sign-in page, like a new mailbox. The system cannot
 * email yet, so the person doing the handover copies the details or sends them on WhatsApp, in the language the RECIPIENT reads (not
 * necessarily the one this screen is in). The password is a secret that is shown once: it is only ever in component state.
 */
export function CredentialsCard({ email, mobile, hasEmail, password, signInUrl, businessName, recipientName }: CredentialsCardProps) {
  const { t, locale } = useLocale();
  const [language, setLanguage] = React.useState<Locale>(locale);
  const [visible, setVisible] = React.useState(false);
  const [copied, setCopied] = React.useState<CopyState>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>();
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async (text: string, which: Exclude<CopyState, 'manual' | null>) => {
    clearTimeout(timer.current);
    if (await copyText(text)) {
      setCopied(which);
    } else {
      // No clipboard permission (an insecure address, an embedded view): show the password so it can be copied by hand.
      setVisible(true);
      setCopied('manual');
    }
    timer.current = setTimeout(() => setCopied(null), 4000);
  };

  const shareOnWhatsApp = () => {
    const message = fill(credentialsMessages[language].card.message, {
      name: recipientName || localPart(email),
      business: businessName,
      website: signInUrl,
      id: email,
      password,
    });
    // Opened from the click, not drawn as a link, so the password is never sitting in the page's markup.
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  const status =
    copied === 'id' ? t('credentials.card.copiedId') : copied === 'password' ? t('credentials.card.copiedPassword') : copied === 'both' ? t('credentials.card.copiedBoth') : copied === 'manual' ? t('credentials.card.copyManual') : '';

  const showSecondaryMobile = Boolean(mobile) && (hasEmail || email.trim().toLowerCase() !== mobile!.trim().toLowerCase());

  return (
    <div className="flex min-w-0 flex-col gap-4" data-testid="credentials-card">
      <dl className="m-0 flex flex-col divide-y divide-outline-variant rounded-m3-md border border-outline-variant bg-surface-container-lowest">
        <div className="flex items-center justify-between gap-2 py-2 pe-2 ps-4">
          <div className="flex min-w-0 flex-col">
            <dt className="text-m3-label-medium text-on-surface-variant">{t('credentials.card.idLabel')}</dt>
            <dd className="m-0 break-all font-mono text-m3-title-medium text-on-surface" data-testid="credentials-id">
              {email}
            </dd>
          </div>
          <EntIconButton icon="content_copy" label={t('credentials.card.copyId')} onClick={() => void copy(email, 'id')} data-testid="credentials-copy-id" />
        </div>
        {showSecondaryMobile ? (
          <div className="flex min-w-0 flex-col px-4 py-2.5">
            <dt className="text-m3-label-medium text-on-surface-variant">{t('credentials.card.mobileLabel')}</dt>
            <dd className="m-0 break-all font-mono text-m3-body-medium text-on-surface" data-testid="credentials-mobile">
              {t('credentials.card.mobileHint', { mobile: mobile! })}
            </dd>
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-2 py-2 pe-2 ps-4">
          <div className="flex min-w-0 flex-col">
            <dt className="text-m3-label-medium text-on-surface-variant">{t('credentials.card.passwordLabel')}</dt>
            <dd className="m-0 break-all font-mono text-m3-title-medium tracking-wider text-on-surface" data-testid="credentials-password" data-visible={visible}>
              {visible ? password : MASK}
            </dd>
          </div>
          <div className="flex shrink-0 items-center">
            <EntIconButton
              icon={visible ? 'visibility_off' : 'visibility'}
              label={visible ? t('credentials.card.hide') : t('credentials.card.show')}
              onClick={() => setVisible((v) => !v)}
              data-testid="credentials-toggle"
            />
            <EntIconButton icon="content_copy" label={t('credentials.card.copyPassword')} onClick={() => void copy(password, 'password')} data-testid="credentials-copy-password" />
          </div>
        </div>
        <div className="flex min-w-0 flex-col px-4 py-3">
          <dt className="text-m3-label-medium text-on-surface-variant">{t('credentials.card.signInAt')}</dt>
          <dd className="m-0 break-all font-mono text-m3-body-medium text-on-surface" data-testid="credentials-address">
            {signInUrl}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center gap-2">
        <EntButton
          variant="outlined"
          icon="content_copy"
          onClick={() => void copy(`${t('credentials.card.idLabel')}: ${email}\n${t('credentials.card.passwordLabel')}: ${password}`, 'both')}
          sx={BTN}
          data-testid="credentials-copy-both"
        >
          {t('credentials.card.copyBoth')}
        </EntButton>
        <EntButton variant="tonal" icon="share" onClick={shareOnWhatsApp} sx={BTN} data-testid="credentials-whatsapp">
          {t('credentials.card.whatsapp')}
        </EntButton>
      </div>

      <p role="status" data-testid="credentials-status" className="m-0 min-h-5 text-m3-body-small text-on-surface-variant">
        {status}
      </p>

      <AppSelect
        label={t('credentials.card.messageLanguage')}
        value={language}
        options={LOCALES.map((code) => ({ value: code, label: LOCALE_META[code].autonym }))}
        onChange={(code) => setLanguage(code as Locale)}
        data-testid="credentials-language"
      />

      <p className="m-0 flex items-start gap-2 text-m3-body-small text-on-surface-variant" data-testid="credentials-note">
        <EntIcon name="info" size={18} className="mt-0.5 shrink-0" />
        {t('credentials.card.shownOnce')}
      </p>
    </div>
  );
}

/**
 * What to say when the person already had an account: nothing was made for them, so there is nothing to hand over. They are on the team
 * and sign in with their own password (a password here would have been a way into somebody else's account).
 */
export function ExistingAccountNote({ email }: { email: string }) {
  const { t } = useLocale();
  return (
    <p className="m-0 rounded-m3-md bg-secondary-container p-4 text-m3-body-large text-on-secondary-container" data-testid="existing-account-note">
      {t('credentials.existingAccount', { email })}
    </p>
  );
}

/** One handover: who it is for, and what they were given. `credentials: null` means they already had an account. */
export interface Handover {
  kind: 'invite' | 'reset';
  name: string;
  email: string;
  credentials: { email: string; loginId?: string; mobile?: string | null; hasEmail?: boolean; password: string } | null;
}

/**
 * The handover in a dialog: the card for a new login or a new password, or the "already has an account" note. The caller keeps `handover`
 * set while the dialog fades out, so the words do not blank before it is gone.
 */
export function CredentialsDialog({ open, handover, businessName, signInUrl, onClose }: { open: boolean; handover: Handover | null; businessName: string; signInUrl: string; onClose: () => void }) {
  const { t } = useLocale();
  if (!handover) return null;
  const name = handover.name || localPart(handover.email);
  const title = handover.credentials ? t(handover.kind === 'invite' ? 'credentials.dialog.titleInvite' : 'credentials.dialog.titleReset', { name }) : t('credentials.dialog.titleExisting', { name });
  return (
    <EntDialog
      open={open}
      title={title}
      onClose={onClose}
      actions={
        <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }} data-testid="credentials-done">
          {t('credentials.dialog.done')}
        </EntButton>
      }
      data-testid="credentials-dialog"
    >
      <div className="flex flex-col gap-4 pt-2">
        {handover.credentials ? (
          <>
            <p className="m-0 text-m3-body-medium">{t(handover.kind === 'invite' ? 'credentials.dialog.leadInvite' : 'credentials.dialog.leadReset', { name })}</p>
            <CredentialsCard
              email={handover.credentials.loginId || handover.credentials.email}
              mobile={handover.credentials.mobile}
              hasEmail={handover.credentials.hasEmail}
              password={handover.credentials.password}
              signInUrl={signInUrl}
              businessName={businessName}
              recipientName={handover.name}
            />
          </>
        ) : (
          <ExistingAccountNote email={handover.email} />
        )}
      </div>
    </EntDialog>
  );
}

/** "Reset password for X?": says the old password stops working, and asks before it does. */
export function ResetPasswordDialog({ open, name, busy, onConfirm, onClose }: { open: boolean; name: string; busy: boolean; onConfirm: () => void; onClose: () => void }) {
  const { t } = useLocale();
  return (
    <EntDialog
      open={open}
      destructive
      title={t('credentials.reset.confirmTitle', { name })}
      onClose={onClose}
      actions={
        <>
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }} data-testid="reset-cancel">
            {t('credentials.reset.cancel')}
          </EntButton>
          <EntButton variant="text" loading={busy} onClick={onConfirm} sx={{ minHeight: px44 }} data-testid="reset-confirm">
            {t('credentials.reset.confirm')}
          </EntButton>
        </>
      }
      data-testid="reset-dialog"
    >
      {t('credentials.reset.confirmBody', { name })}
    </EntDialog>
  );
}
