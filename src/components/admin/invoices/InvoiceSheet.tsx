'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { Invoice } from '@/lib/services/types';
import type { ZoneFormat } from '../orders/time';
import { amountInWords } from './amount-words';
import { InvoiceNumber } from './InvoicesResults';
import { placeOfSupply, stateOfGstin, taxKind } from './invoices-model';
import { useMoney } from './money';

export type Paper = 'a4' | 'thermal';

const LABEL = 'm-0 text-m3-label-large text-on-surface-variant';
const ROW = 'flex items-baseline justify-between gap-4';

/**
 * The tax invoice as a document: who sold, who bought, what, and the tax in full. The same markup is the preview on screen and the
 * page on paper (print.css turns it black on white), and it lays itself out by its own width, not the window's: two columns where
 * there is room (the dialog, A4) and one where there is not (a phone, an 80 mm roll).
 */
export function InvoiceSheet({ invoice, fmt, currency, print = false }: { invoice: Invoice; fmt: ZoneFormat; currency: string; print?: boolean }) {
  const { t, number } = useLocale();
  const money = useMoney(currency);
  const { seller, buyer, totals } = invoice;
  const at = Date.parse(invoice.issuedAt);
  const inter = taxKind(invoice) === 'inter';
  const cancelled = invoice.status === 'cancelled';
  const cityLine = [seller.city, seller.pincode].filter(Boolean).join(' ');
  const buyerState = inter ? stateOfGstin(buyer.gstin) : null;
  const hasBuyer = !!(buyer.name || buyer.mobile || buyer.gstin);
  // The copy for the printer has no test ids of its own, so a test (or a screen reader) finds one invoice, not two.
  const tid = (id: string) => (print ? undefined : id);

  return (
    <article
      aria-label={t('adminInvoices.view.sheetLabel', { number: invoice.number })}
      data-testid={print ? 'invoice-sheet-print' : 'invoice-sheet'}
      data-status={invoice.status}
      className="@container flex flex-col gap-5 text-start text-m3-body-medium text-on-surface"
    >
      <header className="grid gap-4 @md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 flex-col gap-1" data-testid={tid('invoice-seller')}>
          <p className="m-0 break-words text-m3-title-medium">{seller.legalName}</p>
          {seller.name && seller.name !== seller.legalName ? <p className="m-0 break-words text-on-surface-variant">{t('adminInvoices.view.tradingAs', { name: seller.name })}</p> : null}
          <p className="m-0 flex flex-col break-words">
            <span>{seller.address}</span>
            {cityLine ? <span>{cityLine}</span> : null}
            <span>{seller.state}</span>
          </p>
          <dl className="m-0 mt-1 flex flex-col gap-0.5">
            <div className="flex flex-wrap gap-x-2">
              <dt className="text-on-surface-variant">{t('adminInvoices.view.gstin')}</dt>
              <dd className="m-0 font-mono tabular-nums" data-testid={tid('invoice-seller-gstin')}>
                {seller.gstin}
              </dd>
            </div>
            {seller.fssai ? (
              <div className="flex flex-wrap gap-x-2">
                <dt className="text-on-surface-variant">{t('adminInvoices.view.fssai')}</dt>
                <dd className="m-0 font-mono tabular-nums">{seller.fssai}</dd>
              </div>
            ) : null}
          </dl>
        </div>

        <div className="flex flex-col gap-1 @md:items-end @md:text-end">
          <h3 className="m-0 text-m3-title-large">{t('adminInvoices.view.taxInvoice')}</h3>
          <p className="m-0 break-all text-m3-title-small" data-testid={tid('invoice-number')}>
            <InvoiceNumber number={invoice.number} />
          </p>
          <p className="m-0 tabular-nums">
            <time dateTime={invoice.issuedAt} data-testid={tid('invoice-date')}>
              {fmt.date(at)}, {fmt.time(at)}
            </time>
          </p>
          <p className="m-0 font-mono tabular-nums text-on-surface-variant">{t('adminInvoices.view.orderRef', { number: invoice.orderNumber })}</p>
        </div>
      </header>

      {cancelled ? (
        <div className="flex items-start gap-3 rounded-m3-sm border-2 border-error p-3" data-testid={tid('invoice-cancelled')}>
          <EntIcon name="block" size={24} className="mt-0.5 shrink-0 text-error" />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="m-0 text-m3-title-small text-error">{t('adminInvoices.view.cancelledMark')}</p>
            <p className="m-0 break-words">
              {invoice.cancelledAt ? `${t('adminInvoices.view.cancelledOn', { date: fmt.date(Date.parse(invoice.cancelledAt)) })} ` : ''}
              {invoice.cancelReason ? t('adminInvoices.view.cancelledReason', { reason: invoice.cancelReason }) : ''}
            </p>
          </div>
        </div>
      ) : null}

      <section className="grid gap-4 border-y border-outline-variant py-4 @md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-1" data-testid={tid('invoice-buyer')}>
          <h4 className={LABEL}>{t('adminInvoices.view.billedTo')}</h4>
          {hasBuyer ? (
            <>
              {buyer.name ? <p className="m-0 break-words text-m3-body-large">{buyer.name}</p> : null}
              {buyer.mobile ? <p className="m-0 font-mono tabular-nums">{buyer.mobile}</p> : null}
              {buyer.gstin ? (
                <p className="m-0 flex flex-wrap gap-x-2">
                  <span className="text-on-surface-variant">{t('adminInvoices.view.gstin')}</span>
                  <span className="font-mono tabular-nums">{buyer.gstin}</span>
                </p>
              ) : null}
            </>
          ) : (
            <p className="m-0 text-on-surface-variant">{t('adminInvoices.view.noBuyer')}</p>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-1" data-testid={tid('invoice-supply')}>
          <h4 className={LABEL}>{t('adminInvoices.view.placeOfSupply')}</h4>
          <p className="m-0 break-words text-m3-body-large">{placeOfSupply(invoice)}</p>
          <p className="m-0 text-on-surface-variant">{inter ? t('adminInvoices.view.igstNote', { state: buyerState?.name ?? buyerState?.code ?? '' }) : t('adminInvoices.view.cgstSgstNote')}</p>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <p className="m-0 text-m3-body-small text-on-surface-variant" data-testid={tid('invoice-sac')}>
          {t('adminInvoices.view.sac', { code: seller.sac })}
        </p>
        <table className="w-full border-collapse text-start" data-testid={tid('invoice-lines')}>
          <caption className="sr-only">{t('adminInvoices.view.linesCaption')}</caption>
          <thead>
            <tr className="border-b border-outline-variant">
              <th scope="col" className={`${LABEL} py-2 pe-2 text-start font-medium`}>{t('adminInvoices.view.colDescription')}</th>
              <th scope="col" className={`${LABEL} hidden px-2 py-2 text-end font-medium @md:table-cell`}>{t('adminInvoices.view.colQty')}</th>
              <th scope="col" className={`${LABEL} hidden px-2 py-2 text-end font-medium @md:table-cell`}>{t('adminInvoices.view.colRate')}</th>
              <th scope="col" className={`${LABEL} py-2 ps-2 text-end font-medium`}>{t('adminInvoices.view.colAmount')}</th>
            </tr>
          </thead>
          <tbody>
            {/* A line's name already carries the options the guest chose ("Burger (Large, Extra cheese)"), on the live server and in the demo; they are not added again here. */}
            {invoice.lines.map((line, i) => (
              <tr key={`${line.name}-${i}`} className="border-b border-outline-variant align-top last:border-b-0" data-testid={tid('invoice-line')}>
                <td className="py-2 pe-2">
                  <span className="break-words">{line.name}</span>
                  {/* Where the Qty and Rate columns are left out for width, the same facts sit under the name. */}
                  <span className="block font-mono text-m3-body-small tabular-nums text-on-surface-variant @md:hidden">
                    {number(line.quantity)} × {money(line.price)}
                  </span>
                </td>
                <td className="hidden px-2 py-2 text-end tabular-nums @md:table-cell">{number(line.quantity)}</td>
                <td className="hidden px-2 py-2 text-end tabular-nums @md:table-cell">{money(line.price)}</td>
                <td className="py-2 ps-2 text-end tabular-nums">{money(line.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <dl className="m-0 flex w-full flex-col gap-1.5 @md:ms-auto @md:max-w-80" data-testid={tid('invoice-totals')}>
        <div className={ROW}>
          <dt className="text-on-surface-variant">{t('adminInvoices.view.subtotal')}</dt>
          <dd className="m-0 tabular-nums" data-testid={tid('invoice-subtotal')}>{money(totals.subtotal)}</dd>
        </div>
        {totals.discount > 0 ? (
          <div className={ROW}>
            <dt className="text-on-surface-variant">{t('adminInvoices.view.discount')}</dt>
            <dd className="m-0 tabular-nums" data-testid={tid('invoice-discount')}>−{money(totals.discount)}</dd>
          </div>
        ) : null}
        <div className={`${ROW} border-t border-outline-variant pt-1.5`}>
          <dt>{t('adminInvoices.view.taxable')}</dt>
          <dd className="m-0 tabular-nums" data-testid={tid('invoice-taxable')}>{money(totals.taxableValue)}</dd>
        </div>
        {inter ? (
          <div className={ROW}>
            <dt className="text-on-surface-variant">{t('adminInvoices.view.igst', { rate: number(totals.taxRateBps / 100) })}</dt>
            <dd className="m-0 tabular-nums" data-testid={tid('invoice-igst')}>{money(totals.igst)}</dd>
          </div>
        ) : (
          <>
            <div className={ROW}>
              <dt className="text-on-surface-variant">{t('adminInvoices.view.cgst', { rate: number(totals.taxRateBps / 200) })}</dt>
              <dd className="m-0 tabular-nums" data-testid={tid('invoice-cgst')}>{money(totals.cgst)}</dd>
            </div>
            <div className={ROW}>
              <dt className="text-on-surface-variant">{t('adminInvoices.view.sgst', { rate: number(totals.taxRateBps / 200) })}</dt>
              <dd className="m-0 tabular-nums" data-testid={tid('invoice-sgst')}>{money(totals.sgst)}</dd>
            </div>
          </>
        )}
        <div className={`${ROW} mt-1 border-t border-outline-variant pt-2`}>
          <dt className="text-m3-title-small">{t('adminInvoices.view.total')}</dt>
          <dd className="m-0 text-m3-title-large tabular-nums" data-testid={tid('invoice-total')}>{money(totals.total)}</dd>
        </div>
      </dl>

      <footer className="flex flex-col gap-3 border-t border-outline-variant pt-4">
        {currency === 'INR' ? (
          <p className="m-0 flex flex-col gap-0.5">
            <span className="text-on-surface-variant">{t('adminInvoices.view.inWords')}</span>
            <span data-testid={tid('invoice-words')}>{amountInWords(totals.total)}</span>
          </p>
        ) : null}
        <p className="m-0 flex flex-wrap gap-x-2">
          <span className="text-on-surface-variant">{t('adminInvoices.view.payment')}</span>
          <span data-testid={tid('invoice-payment')}>{invoice.paymentMethod === 'upi' ? t('adminInvoices.view.upi') : t('adminInvoices.view.cash')}</span>
        </p>
      </footer>
    </article>
  );
}

/**
 * The invoice as it goes to the printer: a copy that sits next to the app only while the invoice is open (see print.css, which hides
 * everything else on paper and shows this alone, A4 or 80 mm wide). On screen it is never drawn.
 */
export function PrintInvoice({ invoice, fmt, currency, paper }: { invoice: Invoice; fmt: ZoneFormat; currency: string; paper: Paper }) {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="print-invoice" data-paper={paper} aria-hidden="true" data-testid="print-invoice">
      <InvoiceSheet invoice={invoice} fmt={fmt} currency={currency} print />
    </div>,
    document.body,
  );
}
