'use client';

import * as React from 'react';
import { EntButton, EntDialog, EntIcon, EntTextField } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { Invoice, Order } from '@/lib/services/types';
import { useVenue } from '../venue/useVenue';
import { BusinessDetailsBanner } from './BusinessDetailsBanner';
import { useBusinessFacts } from './hooks';
import { invoiceErrorText } from './invoice-errors';
import { GSTIN_PATTERN, invoiceErrorCode, stateOfGstin } from './invoices-model';

const px44 = (theme: any) => theme.spacing(11);

type Field = 'gstin' | 'mobile';

/** A mobile number as people write it: digits, an optional leading "+", spaces between groups; 7 to 15 digits, 15 characters at most. */
const isMobile = (value: string) => /^\+?[\d ]+$/.test(value) && value.length <= 15 && value.replace(/\D/g, '').length >= 7;

/**
 * Who the invoice is for, then issues it. Everything about the buyer is optional (a guest who only wants a bill leaves it blank); a
 * GSTIN is checked against the format as it is typed, and the dialog says when it comes from another state, which turns the
 * invoice into an IGST one. When the restaurant's business details are not saved yet it says so and points to Settings instead of
 * letting the person hit an error.
 */
export function IssueInvoiceDialog({ order, onClose, onIssued }: { order: Pick<Order, 'id' | 'number' | 'guest'>; onClose: () => void; onIssued: (invoice: Invoice) => void }) {
  const { t } = useLocale();
  const { restaurant, admin } = useVenue();
  const facts = useBusinessFacts(admin, restaurant);

  const [name, setName] = React.useState(order.guest?.name ?? '');
  const [mobile, setMobile] = React.useState(order.guest?.mobile ?? '');
  const [gstin, setGstin] = React.useState('');
  const [errors, setErrors] = React.useState<Partial<Record<Field | 'form', string>>>({});
  // The database can say the details are missing even when the settings looked complete here (they were cleared a moment ago).
  const [serverMissing, setServerMissing] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const missing = facts.ready === false || serverMissing;
  const cleanGstin = gstin.trim().toUpperCase();
  const buyerState = cleanGstin.length >= 2 ? stateOfGstin(cleanGstin) : null;
  const sellerState = stateOfGstin(facts.settings?.gstin?.toUpperCase());
  const formatOk = cleanGstin.length === 15 && GSTIN_PATTERN.test(cleanGstin);
  const interstate = formatOk && !!sellerState && !!buyerState && buyerState.code !== sellerState.code;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || missing) return;
    const next: typeof errors = {};
    if (cleanGstin && !formatOk) next.gstin = t('adminInvoices.issue.gstinInvalid');
    if (mobile.trim() && !isMobile(mobile.trim())) next.mobile = t('adminInvoices.issue.mobileInvalid');
    setErrors(next);
    if (next.gstin || next.mobile) return;

    setBusy(true);
    try {
      const buyer = { name: name.trim() || undefined, mobile: mobile.trim() || undefined, gstin: cleanGstin || undefined };
      onIssued(await admin.invoices.issue(restaurant, order.id, buyer));
    } catch (failure) {
      const code = invoiceErrorCode(failure);
      if (code === 'business-details-missing') setServerMissing(true);
      else setErrors(code === 'buyer-gstin-invalid' ? { gstin: t('adminInvoices.issue.gstinInvalid') } : { form: invoiceErrorText(t, failure) });
      setBusy(false);
    }
  };

  return (
    <EntDialog
      open
      title={t('adminInvoices.issue.title', { number: order.number })}
      onClose={busy ? undefined : onClose}
      data-testid="issue-invoice-dialog"
      actions={
        <>
          <EntButton variant="text" onClick={onClose} disabled={busy} sx={{ minHeight: px44 }} data-testid="issue-invoice-close">
            {t('common.close')}
          </EntButton>
          <EntButton variant="filled" type="submit" form="issue-invoice-form" icon="receipt_long" loading={busy} disabled={missing} sx={{ minHeight: px44 }} data-testid="issue-invoice-submit">
            {t('adminInvoices.issue.submit')}
          </EntButton>
        </>
      }
    >
      <form id="issue-invoice-form" noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4 pt-2" data-testid="issue-invoice-form">
        {missing ? <BusinessDetailsBanner compact /> : null}
        <p className="m-0 text-m3-body-medium">{t('adminInvoices.issue.intro')}</p>
        <EntTextField
          label={t('adminInvoices.issue.name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
          slotProps={{ htmlInput: { maxLength: 120, 'data-testid': 'issue-name' } }}
        />
        <EntTextField
          label={t('adminInvoices.issue.mobile')}
          value={mobile}
          onChange={(e) => {
            setMobile(e.target.value);
            setErrors((s) => ({ ...s, mobile: undefined }));
          }}
          error={!!errors.mobile}
          errorText={errors.mobile}
          type="tel"
          autoComplete="off"
          slotProps={{ htmlInput: { maxLength: 15, inputMode: 'tel', 'data-testid': 'issue-mobile' } }}
        />
        <div className="flex flex-col gap-2">
          <EntTextField
            label={t('adminInvoices.issue.gstin')}
            value={gstin}
            onChange={(e) => {
              setGstin(e.target.value.toUpperCase());
              setErrors((s) => ({ ...s, gstin: undefined }));
            }}
            error={!!errors.gstin}
            errorText={errors.gstin}
            supportingText={t('adminInvoices.issue.gstinHint')}
            autoComplete="off"
            slotProps={{ htmlInput: { maxLength: 15, autoCapitalize: 'characters', spellCheck: false, className: 'font-mono', 'data-testid': 'issue-gstin' } }}
          />
          {formatOk ? (
            <p role="status" className="m-0 flex items-start gap-2 px-4 text-m3-body-medium" data-testid="issue-gstin-note" data-interstate={interstate}>
              <EntIcon name="info" size={20} className="mt-0.5 shrink-0 text-on-surface-variant" />
              <span>
                {interstate
                  ? t('adminInvoices.issue.gstinInterstate', { state: buyerState?.name ?? buyerState?.code ?? '' })
                  : sellerState
                    ? t('adminInvoices.issue.gstinSameState')
                    : t('adminInvoices.issue.gstinFormatOk')}
              </span>
            </p>
          ) : null}
        </div>
        {errors.form ? (
          <p role="alert" className="m-0 flex items-start gap-2 text-m3-body-medium text-error" data-testid="issue-invoice-error">
            <EntIcon name="error" size={20} className="mt-0.5 shrink-0" />
            {errors.form}
          </p>
        ) : null}
      </form>
    </EntDialog>
  );
}
