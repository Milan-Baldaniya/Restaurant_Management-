'use client';

import * as React from 'react';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { qrMarkup, qrPng, saveFile, useQrMarkup } from '@/components/admin/venue/qr';
import { CredentialsCard, ExistingAccountNote, useSignInAddress } from '@/components/ui/CredentialsCard';
import type { LoginCredentials } from '@/lib/platform/types';
import { BTN, useCopy } from './ui';

/**
 * What to hand over to a restaurant's owner: an ID (their email or 10-digit mobile) and an auto-generated password for the restaurant's own sign-in page, or, when
 * they already had an account, the note that says there is nothing to hand over.
 */
export function OwnerLogin({
  credentials,
  ownerName,
  ownerEmail,
  ownerLoginId,
  restaurantName,
}: {
  credentials: LoginCredentials | null;
  ownerName: string;
  ownerEmail?: string;
  ownerLoginId?: string;
  restaurantName: string;
}) {
  const signInUrl = useSignInAddress('/admin/login');
  const fallbackId = ownerLoginId || ownerEmail || '';
  if (!credentials) return <ExistingAccountNote email={fallbackId} />;
  return (
    <CredentialsCard
      email={credentials.loginId || credentials.email}
      mobile={credentials.mobile}
      hasEmail={credentials.hasEmail}
      password={credentials.password}
      signInUrl={signInUrl}
      businessName={restaurantName}
      recipientName={ownerName}
    />
  );
}

/**
 * The address guests scan for a restaurant: its QR code (black on white in every theme, as printed), the link in the mono face, and what to
 * do with it. A Free restaurant's guests land on the menu; a Pro restaurant's can order.
 */
export function GuestLinkCard({ url, slug }: { url: string; slug: string }) {
  const { t } = useLocale();
  const svg = useQrMarkup(url);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const fieldId = React.useId();
  const { copy, status } = useCopy(inputRef);
  const [saving, setSaving] = React.useState(false);

  const download = async () => {
    setSaving(true);
    try {
      const markup = svg ?? (await qrMarkup(url));
      saveFile(await qrPng(markup), `${slug}-guest-link.png`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4" data-testid="guest-link">
      <div className="flex flex-col gap-1">
        <label htmlFor={fieldId} className="text-m3-label-large text-on-surface-variant">
          {t('platform.share.guestLink')}
        </label>
        <input
          id={fieldId}
          ref={inputRef}
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
          data-testid="guest-link-field"
          className="min-h-11 w-full min-w-0 rounded-m3-sm border border-outline-variant bg-surface-container-lowest px-3 font-mono text-m3-body-small text-on-surface"
        />
      </div>
      <div className="flex flex-col items-start gap-4 m3-medium:flex-row">
        <div
          role="img"
          aria-label={t('platform.share.qrLabel', { slug })}
          data-testid="guest-qr"
          className="aspect-square w-full max-w-44 shrink-0 rounded-m3-md bg-qr-bg text-qr-fg [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
          dangerouslySetInnerHTML={{ __html: svg ?? '' }}
        />
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-col items-start gap-2">
            <EntButton variant="outlined" icon="content_copy" onClick={() => void copy(url)} sx={BTN} data-testid="guest-link-copy">
              {t('platform.share.copyGuestLink')}
            </EntButton>
            <EntButton variant="outlined" icon="download" loading={saving} onClick={() => void download()} sx={BTN} data-testid="guest-qr-download">
              {t('platform.share.downloadQr')}
            </EntButton>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="guest-link-open"
              className="md-state-layer inline-flex min-h-11 items-center gap-2 rounded-m3-full px-4 text-m3-label-large text-primary no-underline hover:text-primary hover:no-underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
            >
              <EntIcon name="open_in_new" size={20} />
              {t('platform.share.openGuestPage')}
            </a>
          </div>
          <p role="status" className="m-0 min-h-5 text-m3-body-small text-on-surface-variant">
            {status === 'copied' ? t('platform.share.copied') : status === 'manual' ? t('platform.share.copyManual') : ''}
          </p>
        </div>
      </div>
    </div>
  );
}
