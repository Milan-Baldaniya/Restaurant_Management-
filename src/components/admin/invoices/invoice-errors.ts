import type { useLocale } from '@/i18n';
import { invoiceErrorCode } from './invoices-model';

type T = ReturnType<typeof useLocale>['t'];

/** A failed invoice call in the person's language: the stable code names what went wrong, anything else gets a general apology. */
export function invoiceErrorText(t: T, error: unknown): string {
  switch (invoiceErrorCode(error)) {
    case 'order-not-completed':
      return t('adminInvoices.errors.orderNotCompleted');
    case 'business-details-missing':
      return t('adminInvoices.errors.businessMissing');
    case 'buyer-gstin-invalid':
      return t('adminInvoices.errors.buyerGstinInvalid');
    case 'reason-required':
      return t('adminInvoices.errors.reasonRequired');
    case 'forbidden':
      return t('adminInvoices.errors.forbidden');
    case 'module-disabled':
      return t('adminInvoices.errors.moduleDisabled');
    case 'not-found':
      return t('adminInvoices.errors.notFound');
    default:
      return t('adminInvoices.errors.unknown');
  }
}
