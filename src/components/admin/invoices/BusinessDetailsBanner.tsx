'use client';

import Link from 'next/link';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';

const px44 = (theme: any) => theme.spacing(11);

/** Where the restaurant's legal name, GSTIN, address and state are kept. */
export const BUSINESS_SETTINGS_HREF = '/admin/settings?section=business';

/**
 * The friendly stand-in for the database's `business-details-missing`: it says what an invoice needs and takes the person to the
 * place that fixes it, instead of showing a raw error.
 */
export function BusinessDetailsBanner({ compact = false }: { compact?: boolean }) {
  const { t } = useLocale();
  return (
    <div role="status" data-testid="business-banner" className="flex flex-col gap-3 rounded-m3-lg bg-warning-container p-4 text-on-warning-container m3-medium:flex-row m3-medium:items-center">
      <EntIcon name="domain_verification" size={24} className="shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="m-0 text-m3-title-small">{t('adminInvoices.business.title')}</p>
        <p className="m-0 text-m3-body-medium">{compact ? t('adminInvoices.business.bodyShort') : t('adminInvoices.business.body')}</p>
      </div>
      <EntButton variant="tonal" icon="settings" sx={{ minHeight: px44, flexShrink: 0 }} data-testid="business-settings-link" {...({ component: Link, href: BUSINESS_SETTINGS_HREF } as object)}>
        {t('adminInvoices.business.action')}
      </EntButton>
    </div>
  );
}
