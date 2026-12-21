'use client';

import * as React from 'react';
import { EntButton, EntCheckbox, EntIcon, EntSwitch, EntTextField } from '@/design-system/ent';
import { LOCALES, LOCALE_META, useLocale, type Locale } from '@/i18n';
import { CURRENCIES } from '@/lib/venue-errors';
import type { Plan } from '@/lib/services/types';
import { AppSelect } from '@/components/ui/AppSelect';
import { FileUploadDropzone } from '@/components/ui/FileUploadDropzone';
import { SettingsCard } from './SettingsCard';
import type { DraftErrors, SettingsDraft } from './settingsModel';
import { zoneOptions } from './timezones';
import { copyText } from '@/lib/clipboard';
import { normalizeGoogleReviewLink } from '@/lib/reviews/google-link';

const px44 = (theme: any) => theme.spacing(11);
const INTL_TAG: Record<Locale, string> = { en: 'en-IN', hi: 'hi-IN', gu: 'gu-IN' };

export interface SectionProps {
  draft: SettingsDraft;
  patch: (change: Partial<SettingsDraft>) => void;
  errors: DraftErrors;
}

/** Name, the permanent guest link, and the logo. */
export function GeneralSection({ draft, patch, errors, slug, onToast, children }: SectionProps & { slug: string; onToast: (message: string) => void; children?: React.ReactNode }) {
  const { t } = useLocale();
  const [origin, setOrigin] = React.useState('');
  const linkRef = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => setOrigin(window.location.origin), []);
  const guestLink = `${origin}/r/${slug}?menu=v2`;
  const googleLink = normalizeGoogleReviewLink(draft.googleLink);

  const copyLink = async () => {
    if (await copyText(guestLink, linkRef.current)) {
      onToast(t('adminVenue.settings.linkCopied'));
    } else {
      // No clipboard access: select the link so it can be copied by hand.
      linkRef.current?.select();
    }
  };

  return (
    <>
      <SettingsCard id="settings-profile" title={t('adminVenue.settings.profileTitle')}>
        <EntTextField
          label={t('adminVenue.settings.nameLabel')}
          value={draft.name}
          onChange={(e) => patch({ name: e.target.value })}
          error={!!errors.name}
          errorText={t('adminVenue.settings.nameRequired')}
          autoComplete="organization"
          data-testid="settings-name"
        />
        <div className="flex flex-wrap items-start gap-2">
          <div className="min-w-0 flex-1 basis-60">
            <EntTextField
              label={t('adminVenue.settings.linkLabel')}
              value={guestLink}
              supportingText={t('adminVenue.settings.linkHint', { slug })}
              slotProps={{ htmlInput: { readOnly: true, ref: linkRef, 'data-testid': 'guest-link' } }}
            />
          </div>
          <EntButton variant="outlined" icon="content_copy" onClick={() => void copyLink()} sx={{ minHeight: px44, marginBlockStart: 1 }} data-testid="copy-link">
            {t('adminVenue.settings.copyLink')}
          </EntButton>
        </div>
      </SettingsCard>

      <SettingsCard id="settings-logo" title={t('adminVenue.settings.logoTitle')}>
        <FileUploadDropzone label={t('adminVenue.settings.logoLabel')} shape="square" maxDimension={512} value={draft.logoUrl} onChange={(logoUrl) => patch({ logoUrl })} />
      </SettingsCard>

      <SettingsCard id="settings-google" title={t('adminVenue.settings.googleTitle')} body={t('adminVenue.settings.googleBody')}>
        <div className="flex flex-wrap items-start gap-2">
          <div className="min-w-0 flex-1 basis-60">
            <EntTextField
              label={t('adminVenue.settings.googleLabel')}
              value={draft.googleLink}
              onChange={(e) => patch({ googleLink: e.target.value })}
              error={!!errors.googleLink}
              errorText={t('adminVenue.settings.googleInvalid')}
              supportingText={t('adminVenue.settings.googleHint')}
              slotProps={{ htmlInput: { inputMode: 'url', autoCapitalize: 'none', spellCheck: false, autoComplete: 'off', 'data-testid': 'google-link' } }}
            />
          </div>
          {googleLink.ok && googleLink.url ? (
            <EntButton variant="outlined" icon="open_in_new" onClick={() => window.open(googleLink.url as string, '_blank', 'noopener,noreferrer')} sx={{ minHeight: px44, marginBlockStart: 1 }} data-testid="google-link-test">
              {t('adminVenue.settings.googleTest')}
            </EntButton>
          ) : null}
        </div>
      </SettingsCard>

      {children}
    </>
  );
}

/** Which languages guests can switch between, and the one the menu opens in. */
export function LanguagesSection({ draft, patch }: SectionProps) {
  const { t } = useLocale();

  const toggleLocale = (code: Locale, on: boolean) => {
    const enabled = LOCALES.filter((l) => (l === code ? on : draft.enabledLocales.includes(l)));
    patch({ enabledLocales: enabled, defaultLocale: enabled.includes(draft.defaultLocale) ? draft.defaultLocale : 'en' });
  };

  return (
    <SettingsCard id="settings-languages" title={t('adminVenue.settings.languagesTitle')} body={t('adminVenue.settings.languagesBody')}>
      <div role="group" aria-labelledby="settings-languages" className="flex flex-col">
        {LOCALES.map((code) => (
          <EntCheckbox
            key={code}
            label={LOCALE_META[code].autonym}
            supportingText={code === 'en' ? t('adminVenue.settings.alwaysOn') : undefined}
            checked={draft.enabledLocales.includes(code)}
            disabled={code === 'en'}
            onChange={(e) => toggleLocale(code, e.target.checked)}
            data-testid={`locale-${code}`}
          />
        ))}
      </div>
      <AppSelect
        label={t('adminVenue.settings.defaultLanguage')}
        value={draft.defaultLocale}
        options={draft.enabledLocales.map((code) => ({ value: code, label: LOCALE_META[code].autonym }))}
        onChange={(code) => patch({ defaultLocale: code as Locale })}
        data-testid="default-locale"
      />
    </SettingsCard>
  );
}

/** The currency of the prices and the GST rate added to every bill. */
export function CurrencySection({ draft, patch, errors }: SectionProps) {
  const { t, locale } = useLocale();

  const currencyNames = React.useMemo(() => {
    try {
      return new Intl.DisplayNames([INTL_TAG[locale]], { type: 'currency' });
    } catch {
      return null;
    }
  }, [locale]);

  const currencyLabel = (code: string) => {
    let name: string | undefined;
    try {
      name = currencyNames?.of(code);
    } catch {
      name = undefined;
    }
    return name && name !== code ? `${name} (${code})` : code;
  };

  return (
    <>
      <SettingsCard id="settings-currency" title={t('adminVenue.settings.currencyTitle')}>
        <AppSelect
          label={t('adminVenue.settings.currencyLabel')}
          value={draft.currency}
          options={CURRENCIES.map((code) => ({ value: code, label: currencyLabel(code) }))}
          onChange={(currency) => patch({ currency })}
          data-testid="currency"
        />
      </SettingsCard>

      <SettingsCard id="settings-gst" title={t('adminVenue.settings.gstTitle')}>
        <EntTextField
          label={t('adminVenue.settings.gstLabel')}
          value={draft.gst}
          onChange={(e) => patch({ gst: e.target.value })}
          error={!!errors.gst}
          errorText={t('adminVenue.settings.gstInvalid')}
          supportingText={t('adminVenue.settings.gstHint')}
          slotProps={{ htmlInput: { inputMode: 'decimal', autoComplete: 'off', 'data-testid': 'gst-input' } }}
        />
      </SettingsCard>
    </>
  );
}

/** The details printed on tax invoices. Each is optional; a filled one is checked for its format as it is typed. */
export function BusinessSection({ draft, patch, errors, plan }: SectionProps & { plan: Plan }) {
  const { t } = useLocale();
  return (
    <SettingsCard id="settings-business" title={t('adminVenue.settings.businessTitle')} body={t('adminVenue.settings.businessBody')}>
      {plan === 'free' ? (
        <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface-variant" data-testid="business-free-note">
          <EntIcon name="info" size={20} className="mt-0.5 shrink-0" />
          {t('adminVenue.settings.businessFreeNote')}
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-4 m3-medium:grid-cols-2">
        <div className="m3-medium:col-span-2">
          <EntTextField
            label={t('adminVenue.settings.legalNameLabel')}
            value={draft.legalName}
            onChange={(e) => patch({ legalName: e.target.value })}
            supportingText={t('adminVenue.settings.legalNameHint')}
            autoComplete="organization"
            slotProps={{ htmlInput: { 'data-testid': 'legal-name' } }}
          />
        </div>
        <EntTextField
          label={t('adminVenue.settings.gstinLabel')}
          value={draft.gstin}
          onChange={(e) => patch({ gstin: e.target.value.toUpperCase().replace(/\s/g, '') })}
          error={!!errors.gstin}
          errorText={t('adminVenue.settings.gstinInvalid')}
          supportingText={t('adminVenue.settings.gstinHint')}
          slotProps={{ htmlInput: { maxLength: 15, autoCapitalize: 'characters', spellCheck: false, autoComplete: 'off', 'data-testid': 'gstin' } }}
        />
        <EntTextField
          label={t('adminVenue.settings.fssaiLabel')}
          value={draft.fssai}
          onChange={(e) => patch({ fssai: e.target.value.replace(/\D/g, '') })}
          error={!!errors.fssai}
          errorText={t('adminVenue.settings.fssaiInvalid')}
          supportingText={t('adminVenue.settings.fssaiHint')}
          slotProps={{ htmlInput: { maxLength: 14, inputMode: 'numeric', autoComplete: 'off', 'data-testid': 'fssai' } }}
        />
        <div className="m3-medium:col-span-2">
          <EntTextField
            label={t('adminVenue.settings.addressLabel')}
            value={draft.addressLine}
            onChange={(e) => patch({ addressLine: e.target.value })}
            autoComplete="street-address"
            slotProps={{ htmlInput: { 'data-testid': 'address-line' } }}
          />
        </div>
        <EntTextField
          label={t('adminVenue.settings.cityLabel')}
          value={draft.city}
          onChange={(e) => patch({ city: e.target.value })}
          autoComplete="address-level2"
          slotProps={{ htmlInput: { 'data-testid': 'city' } }}
        />
        <EntTextField
          label={t('adminVenue.settings.stateLabel')}
          value={draft.state}
          onChange={(e) => patch({ state: e.target.value })}
          autoComplete="address-level1"
          slotProps={{ htmlInput: { 'data-testid': 'state' } }}
        />
        <EntTextField
          label={t('adminVenue.settings.pincodeLabel')}
          value={draft.pincode}
          onChange={(e) => patch({ pincode: e.target.value.replace(/\D/g, '') })}
          error={!!errors.pincode}
          errorText={t('adminVenue.settings.pincodeInvalid')}
          autoComplete="postal-code"
          slotProps={{ htmlInput: { maxLength: 6, inputMode: 'numeric', 'data-testid': 'pincode' } }}
        />
        <EntTextField
          label={t('adminVenue.settings.prefixLabel')}
          value={draft.invoicePrefix}
          onChange={(e) => patch({ invoicePrefix: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })}
          error={!!errors.invoicePrefix}
          errorText={t('adminVenue.settings.prefixInvalid')}
          supportingText={t('adminVenue.settings.prefixHint')}
          slotProps={{ htmlInput: { maxLength: 3, autoCapitalize: 'characters', spellCheck: false, autoComplete: 'off', 'data-testid': 'invoice-prefix' } }}
        />
      </div>
    </SettingsCard>
  );
}

/** Whether a table's QR link works without its secret, and the time zone "today" follows. */
export function SecuritySection({ draft, patch, savedZone }: SectionProps & { savedZone: string }) {
  const { t, locale } = useLocale();
  // The zone as saved (not as edited), so one outside the curated list stays on offer after the person picks another.
  const zones = React.useMemo(() => zoneOptions(locale, savedZone), [locale, savedZone]);

  return (
    <>
      <SettingsCard id="settings-tables" title={t('adminVenue.settings.tokenTitle')} body={t('adminVenue.settings.tokenBody')}>
        <EntSwitch label={t('adminVenue.settings.tokenLabel')} checked={draft.requireTableToken} onChange={(e) => patch({ requireTableToken: e.target.checked })} data-testid="require-token" />
        <p className="m-0 flex items-start gap-2 text-m3-body-small text-on-surface-variant">
          <EntIcon name="info" size={18} className="mt-0.5 shrink-0" />
          {t('adminVenue.settings.tokenRotate')}
        </p>
      </SettingsCard>

      <SettingsCard id="settings-timezone" title={t('adminVenue.settings.timezoneTitle')} body={t('adminVenue.settings.timezoneBody')}>
        <AppSelect label={t('adminVenue.settings.timezoneLabel')} value={draft.timezone} options={zones} onChange={(timezone) => patch({ timezone })} data-testid="timezone" />
      </SettingsCard>
    </>
  );
}

const FREE_ITEMS = ['menu', 'qr', 'offers', 'reviews', 'activity', 'settings'] as const;
const PRO_ITEMS = ['ordering', 'waiter', 'orderHistory', 'invoices', 'kitchen', 'staff'] as const;

type PlanItem = (typeof FREE_ITEMS)[number] | (typeof PRO_ITEMS)[number];

function ItemList({ labelledBy, items, icon }: { labelledBy: string; items: readonly PlanItem[]; icon: string }) {
  const { t } = useLocale();
  return (
    <ul aria-labelledby={labelledBy} className="m-0 flex list-none flex-col gap-2 p-0">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 text-m3-body-large">
          <EntIcon name={icon} size={24} className="shrink-0 text-primary" />
          <span className="min-w-0 break-words">{t(`adminVenue.settings.planItem.${item}`)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Read-only: the plan the restaurant is on, what it includes, what Pro adds on Free, and how to change it. There is no billing here. */
export function PlanSection({ plan }: { plan: Plan }) {
  const { t } = useLocale();
  const pro = plan === 'pro';
  return (
    <>
      <SettingsCard id="settings-plan" icon="workspace_premium" eyebrow={t('adminVenue.settings.planCurrent')} title={t(pro ? 'adminVenue.settings.planPro' : 'adminVenue.settings.planFree')} body={t(pro ? 'adminVenue.settings.planProBody' : 'adminVenue.settings.planFreeBody')}>
        <div className="flex flex-col gap-3">
          <h4 id="plan-includes" className="m-0 text-m3-title-small">
            {t('adminVenue.settings.planIncludes')}
          </h4>
          <ItemList labelledBy="plan-includes" items={pro ? [...FREE_ITEMS, ...PRO_ITEMS] : FREE_ITEMS} icon="check" />
        </div>
      </SettingsCard>

      {pro ? null : (
        <SettingsCard id="settings-plan-pro" title={t('adminVenue.settings.planProAdds')}>
          <ItemList labelledBy="settings-plan-pro" items={PRO_ITEMS} icon="add_circle" />
        </SettingsCard>
      )}

      <SettingsCard id="settings-plan-contact" icon="support_agent" title={t('adminVenue.settings.planContact')} body={t('adminVenue.settings.planContactBody')} />
    </>
  );
}
