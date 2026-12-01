'use client';

import * as React from 'react';
import { EntButton, EntDialog, EntTextField } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { Invoice } from '@/lib/services/types';
import { useVenue } from '../venue/useVenue';
import { invoiceErrorText } from './invoice-errors';

const px44 = (theme: any) => theme.spacing(11);
const REASON_MAX = 300;

/**
 * Cancelling keeps the invoice's number and drops it from the totals, and it cannot be undone, so the person says why first. The
 * reason is required (the database refuses without one) and is written on the invoice.
 */
export function CancelInvoiceDialog({ invoice, onClose, onCancelled }: { invoice: Invoice; onClose: () => void; onCancelled: (invoice: Invoice) => void }) {
  const { t } = useLocale();
  const { restaurant, admin } = useVenue();
  const [reason, setReason] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!reason.trim()) {
      setError(t('adminInvoices.cancel.reasonRequired'));
      return;
    }
    setBusy(true);
    try {
      onCancelled(await admin.invoices.cancel(restaurant, invoice.id, reason.trim()));
    } catch (failure) {
      setError(invoiceErrorText(t, failure));
      setBusy(false);
    }
  };

  return (
    <EntDialog
      open
      title={t('adminInvoices.cancel.title', { number: invoice.number })}
      onClose={busy ? undefined : onClose}
      data-testid="cancel-invoice-dialog"
      actions={
        <>
          <EntButton variant="text" onClick={onClose} disabled={busy} sx={{ minHeight: px44 }} data-testid="cancel-invoice-keep">
            {t('adminInvoices.cancel.keep')}
          </EntButton>
          <EntButton variant="text" type="submit" form="cancel-invoice-form" icon="block" loading={busy} sx={{ minHeight: px44, color: 'error.main' }} data-testid="cancel-invoice-confirm">
            {t('adminInvoices.cancel.confirm')}
          </EntButton>
        </>
      }
    >
      <form id="cancel-invoice-form" noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4 pt-2">
        <p className="m-0 text-m3-body-medium">{t('adminInvoices.cancel.body')}</p>
        <EntTextField
          label={t('adminInvoices.cancel.reasonLabel')}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setError(null);
          }}
          multiline
          rows={3}
          counterMax={REASON_MAX}
          supportingText={t('adminInvoices.cancel.reasonHint')}
          error={!!error}
          errorText={error ?? undefined}
          required
          autoFocus
          slotProps={{ htmlInput: { maxLength: REASON_MAX, 'data-testid': 'cancel-invoice-reason' } }}
          data-testid="cancel-invoice-reason-field"
        />
      </form>
    </EntDialog>
  );
}
