'use client';

import * as React from 'react';
import Link from 'next/link';
import { EntButton, EntDialog, EntIconButton, EntSegmentedButtons, useWindowSizeClass, type EntDialogProps } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { Invoice } from '@/lib/services/types';
import { useToast } from '../orders/FilterFields';
import type { ZoneFormat } from '../orders/time';
import { CancelInvoiceDialog } from './CancelInvoiceDialog';
import { InvoiceSheet, PrintInvoice, type Paper } from './InvoiceSheet';
import { copyText } from './clipboard';

// EntDialog forwards `fullScreen` to MUI's Dialog, but its type declaration leaves it out.
const Dialog = EntDialog as React.ComponentType<EntDialogProps & { fullScreen?: boolean }>;

const px44 = (theme: any) => theme.spacing(11);
const PAPER_KEY = 'rm:v1:invoice-paper';

/** The paper last printed on is the paper offered next time: a till prints receipts all day, an office prints A4. */
function usePaper(): [Paper, (paper: Paper) => void] {
  const [paper, setPaper] = React.useState<Paper>('a4');
  React.useEffect(() => {
    try {
      if (window.localStorage.getItem(PAPER_KEY) === 'thermal') setPaper('thermal');
    } catch {
      /* blocked storage: A4 */
    }
  }, []);
  const choose = React.useCallback((next: Paper) => {
    setPaper(next);
    try {
      window.localStorage.setItem(PAPER_KEY, next);
    } catch {
      /* the choice just won't persist */
    }
  }, []);
  return [paper, choose];
}

export interface InvoiceViewProps {
  invoice: Invoice;
  fmt: ZoneFormat;
  /** The restaurant's currency code. */
  currency: string;
  /** Where "Open order" goes; left out where the order is already on screen. */
  orderHref?: string;
  onClose: () => void;
  /** The invoice after a change (it was cancelled). */
  onChange: (invoice: Invoice) => void;
}

/**
 * One tax invoice in full. A centred dialog on a tablet, the whole screen on a phone, and a sheet docked to the end of the window
 * from 840px up, so the list stays visible beside it. It prints on A4 or as an 80 mm receipt, copies its number, opens its order, and
 * cancels (with a reason).
 */
export function InvoiceView({ invoice, fmt, currency, orderHref, onClose, onChange }: InvoiceViewProps) {
  const { t } = useLocale();
  const size = useWindowSizeClass();
  const compact = size === 'compact';
  const sheet = size === 'expanded' || size === 'large' || size === 'xlarge';
  const [paper, setPaper] = usePaper();
  const [cancelling, setCancelling] = React.useState(false);
  const { show, toast } = useToast();
  const cancelled = invoice.status === 'cancelled';

  // "Save as PDF" names the file after the page's title, so while printing the title is the invoice number.
  React.useEffect(() => {
    let previous = document.title;
    const before = () => {
      previous = document.title;
      document.title = invoice.number.replace(/[\\/]/g, '-');
    };
    const after = () => {
      document.title = previous;
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, [invoice.number]);

  const sheetStyle = sheet
    ? {
        position: 'fixed',
        insetBlock: 0,
        insetInlineEnd: 0,
        margin: 0,
        width: (theme: any) => theme.spacing(160),
        maxWidth: '100%',
        height: '100%',
        maxHeight: '100%',
        borderRadius: 'var(--md-sys-shape-corner-extra-large) 0 0 var(--md-sys-shape-corner-extra-large)',
      }
    : { maxWidth: 640 };

  const copyNumber = async () => show((await copyText(invoice.number)) ? t('adminInvoices.view.copied', { number: invoice.number }) : t('adminInvoices.view.copyFailed'));

  return (
    <>
      <Dialog
        open
        onClose={onClose}
        fullScreen={compact}
        title={t('adminInvoices.view.title', { number: invoice.number })}
        sx={sheetStyle}
        data-testid="invoice-dialog"
        actions={
          <div className="no-print flex w-full flex-wrap items-center justify-between gap-2">
            {cancelled ? (
              <span />
            ) : (
              <EntButton variant="text" icon="block" onClick={() => setCancelling(true)} sx={{ minHeight: px44, color: 'error.main' }} data-testid="invoice-cancel">
                {t('adminInvoices.view.cancelInvoice')}
              </EntButton>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              {orderHref ? (
                <EntButton variant="text" icon="open_in_new" sx={{ minHeight: px44 }} data-testid="invoice-open-order" {...({ component: Link, href: orderHref } as object)}>
                  {t('adminInvoices.view.openOrder', { number: invoice.orderNumber })}
                </EntButton>
              ) : null}
              <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }} data-testid="invoice-close">
                {t('common.close')}
              </EntButton>
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-4 text-on-surface" data-testid="invoice-detail" data-invoice-number={invoice.number}>
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <EntSegmentedButtons
              label={t('adminInvoices.view.paper')}
              value={paper}
              onChange={(next: Paper | null) => next && setPaper(next)}
              segments={[
                { value: 'a4', label: t('adminInvoices.view.paperA4') },
                { value: 'thermal', label: t('adminInvoices.view.paperThermal') },
              ]}
              data-testid="invoice-paper"
            />
            <div className="ms-auto flex items-center gap-2">
              <EntIconButton icon="content_copy" label={t('adminInvoices.view.copyNumber')} onClick={() => void copyNumber()} sx={{ width: px44, height: px44 }} data-testid="invoice-copy" />
              <EntButton variant="tonal" icon="print" onClick={() => window.print()} sx={{ minHeight: px44 }} data-testid="invoice-print">
                {t('adminInvoices.view.print')}
              </EntButton>
            </div>
          </div>

          <div className="rounded-m3-md border border-outline-variant bg-surface-container-lowest p-4 m3-medium:p-6">
            <InvoiceSheet invoice={invoice} fmt={fmt} currency={currency} />
          </div>
        </div>
      </Dialog>

      <PrintInvoice invoice={invoice} fmt={fmt} currency={currency} paper={paper} />

      {cancelling ? (
        <CancelInvoiceDialog
          invoice={invoice}
          onClose={() => setCancelling(false)}
          onCancelled={(next) => {
            setCancelling(false);
            onChange(next);
            show(t('adminInvoices.cancel.done', { number: next.number }));
          }}
        />
      ) : null}
      {toast}
    </>
  );
}
