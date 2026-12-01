'use client';

import * as React from 'react';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { Invoice, InvoicePage } from '@/lib/services/types';
import type { ZoneFormat } from '../orders/time';
import { invoiceTax, splitNumber, taxKind } from './invoices-model';

const px44 = (theme: any) => theme.spacing(11);

type Money = (amount: number) => string;

/**
 * An invoice number as the books read it: the prefix and financial year quiet, the running number set apart. The text stays one
 * unbroken "INV/26-27/000012", so it can be selected, copied and found as written.
 */
export function InvoiceNumber({ number, className = '' }: { number: string; className?: string }) {
  const parts = splitNumber(number);
  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {parts ? (
        <>
          <span className="text-on-surface-variant">{`${parts.prefix}/${parts.year}/`}</span>
          <span className="font-medium">{parts.running}</span>
        </>
      ) : (
        number
      )}
    </span>
  );
}

const STATUS_TONE = {
  issued: 'bg-surface-container-highest text-on-surface',
  cancelled: 'bg-error-container text-on-error-container',
} as const;
const STATUS_ICON = { issued: 'check_circle', cancelled: 'block' } as const;

/** Issued or cancelled, as an icon and a word. Colour only reinforces them. */
export function InvoiceStatusChip({ status }: { status: Invoice['status'] }) {
  const { t } = useLocale();
  return (
    <span data-testid="invoice-status" data-status={status} className={`inline-flex items-center gap-1 rounded-m3-sm px-2 py-1 text-m3-label-medium ${STATUS_TONE[status]}`}>
      <EntIcon name={STATUS_ICON[status]} size={18} />
      {t(`adminInvoices.status.${status}`)}
    </span>
  );
}

// ── The totals over everything that matches ─────────────────────────────────────────────────────────────────────────────────────

const CELL =
  'flex min-w-0 flex-col gap-1 border-outline-variant p-4 [&:nth-child(even)]:border-s [&:nth-child(n+3)]:border-t m3-medium:[&:nth-child(n+3)]:border-t-0 m3-medium:[&:not(:first-child)]:border-s';

/**
 * Count, taxable value, GST and total over every invoice the filters match (not just the page on screen); cancelled invoices are not
 * in them. The total is the one figure that carries the accent.
 */
export function InvoiceSummary({ summary, loading, money }: { summary: InvoicePage['summary'] | null; loading: boolean; money: Money }) {
  const { t, number } = useLocale();
  const cells = [
    { key: 'count', label: t('adminInvoices.list.sumCount'), value: summary ? number(summary.count) : null },
    { key: 'taxable', label: t('adminInvoices.list.sumTaxable'), value: summary ? money(summary.taxableValue) : null },
    { key: 'gst', label: t('adminInvoices.list.sumGst'), value: summary ? money(summary.tax) : null },
    { key: 'total', label: t('adminInvoices.list.sumTotal'), value: summary ? money(summary.total) : null },
  ];
  return (
    <section aria-label={t('adminInvoices.list.summaryLabel')} aria-busy={loading} data-testid="invoices-summary" className="flex flex-col gap-2">
      <dl className="m-0 grid grid-cols-2 overflow-hidden rounded-m3-lg border border-outline-variant bg-surface-container-low m3-medium:grid-cols-4">
        {cells.map((c) => (
          <div key={c.key} className={CELL}>
            <dt className="text-m3-body-medium text-on-surface-variant">{c.label}</dt>
            <dd className={`m-0 break-words text-m3-title-large tabular-nums ${c.key === 'total' ? 'text-primary' : 'text-on-surface'}`} data-testid={`summary-${c.key}`}>
              {c.value ?? <span className="block h-7 w-20 rounded-m3-xs bg-surface-container-high" aria-hidden="true" />}
            </dd>
          </div>
        ))}
      </dl>
      <p className="m-0 px-1 text-m3-body-small text-on-surface-variant">{t('adminInvoices.list.summaryNote')}</p>
    </section>
  );
}

// ── The list ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

function Buyer({ invoice }: { invoice: Invoice }) {
  const { t } = useLocale();
  const { name, gstin } = invoice.buyer;
  if (!name && !gstin) {
    return (
      <>
        <span aria-hidden="true" className="text-on-surface-variant">
          —
        </span>
        <span className="sr-only">{t('adminInvoices.list.noBuyer')}</span>
      </>
    );
  }
  return (
    <span className="flex flex-col">
      {name ? <span className="break-words">{name}</span> : null}
      {gstin ? <span className="font-mono text-m3-body-small tabular-nums text-on-surface-variant">{gstin}</span> : null}
    </span>
  );
}

/** The tax kind under the amount, so an interstate invoice is visible in the list. */
function TaxKind({ invoice }: { invoice: Invoice }) {
  const { t } = useLocale();
  return <span className="text-m3-body-small text-on-surface-variant">{taxKind(invoice) === 'inter' ? t('adminInvoices.list.igst') : t('adminInvoices.list.cgstSgst')}</span>;
}

/** A cancelled invoice's figures stay readable but are struck through: they are no longer in the totals. */
const figure = (invoice: Invoice) => (invoice.status === 'cancelled' ? 'text-on-surface-variant line-through' : '');

const HEAD = 'px-3 py-3 text-start text-m3-label-large font-medium text-on-surface-variant';

const Row = React.memo(function Row({ invoice, fmt, money, onOpen }: { invoice: Invoice; fmt: ZoneFormat; money: Money; onOpen: (invoice: Invoice) => void }) {
  const { t } = useLocale();
  const at = Date.parse(invoice.issuedAt);
  return (
    <tr
      data-testid={`invoice-row-${invoice.number}`}
      data-status={invoice.status}
      // The number's button is the keyboard and screen-reader way in; a click anywhere on the row is the same thing for a mouse.
      onClick={() => {
        if (!window.getSelection()?.toString()) onOpen(invoice);
      }}
      className="cursor-pointer border-b border-outline-variant align-top text-m3-body-medium hover:bg-surface-container focus-within:bg-surface-container last:border-b-0"
    >
      <td className="px-3 py-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(invoice);
          }}
          aria-label={t('adminInvoices.list.open', { number: invoice.number })}
          data-testid={`open-invoice-${invoice.number}`}
          className="-mx-2 -my-2 flex min-h-11 flex-col items-start justify-center rounded-m3-sm px-2 text-start text-m3-title-small text-on-surface"
        >
          <InvoiceNumber number={invoice.number} />
          <span className="font-mono text-m3-body-small font-normal tabular-nums text-on-surface-variant">{t('adminInvoices.list.orderRef', { number: invoice.orderNumber })}</span>
        </button>
      </td>
      <td className="px-3 py-3">
        <time dateTime={invoice.issuedAt} className="flex flex-col">
          <span>{fmt.date(at)}</span>
          <span className="text-m3-body-small text-on-surface-variant">{fmt.time(at)}</span>
        </time>
      </td>
      <td className="max-w-64 px-3 py-3">
        <Buyer invoice={invoice} />
      </td>
      <td className={`px-3 py-3 text-end tabular-nums ${figure(invoice)}`}>{money(invoice.totals.taxableValue)}</td>
      <td className="px-3 py-3 text-end tabular-nums">
        <span className="flex flex-col items-end">
          <span className={figure(invoice)}>{money(invoiceTax(invoice))}</span>
          <TaxKind invoice={invoice} />
        </span>
      </td>
      <td className={`px-3 py-3 text-end font-medium tabular-nums ${figure(invoice)}`}>{money(invoice.totals.total)}</td>
      <td className="px-3 py-3">
        <InvoiceStatusChip status={invoice.status} />
      </td>
    </tr>
  );
});

/** The wide layout: a table, one row per invoice. */
export function InvoicesTable({ invoices, fmt, money, onOpen }: { invoices: Invoice[]; fmt: ZoneFormat; money: Money; onOpen: (invoice: Invoice) => void }) {
  const { t } = useLocale();
  return (
    <div
      role="region"
      tabIndex={0}
      aria-label={t('adminInvoices.list.listCaption')}
      className="overflow-x-auto rounded-m3-lg border border-outline-variant bg-surface-container-low focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
    >
      <table className="w-full border-collapse text-start" data-testid="invoices-table-view">
        <caption className="sr-only">{t('adminInvoices.list.listCaption')}</caption>
        <thead>
          <tr className="border-b border-outline-variant">
            <th scope="col" className={HEAD}>{t('adminInvoices.list.colInvoice')}</th>
            <th scope="col" className={HEAD}>{t('adminInvoices.list.colDate')}</th>
            <th scope="col" className={HEAD}>{t('adminInvoices.list.colBuyer')}</th>
            <th scope="col" className={`${HEAD} text-end`}>{t('adminInvoices.list.colTaxable')}</th>
            <th scope="col" className={`${HEAD} text-end`}>{t('adminInvoices.list.colGst')}</th>
            <th scope="col" className={`${HEAD} text-end`}>{t('adminInvoices.list.colTotal')}</th>
            <th scope="col" className={HEAD}>{t('adminInvoices.list.colStatus')}</th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((i) => (
            <Row key={i.id} invoice={i} fmt={fmt} money={money} onOpen={onOpen} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

const Card = React.memo(function Card({ invoice, fmt, money, onOpen }: { invoice: Invoice; fmt: ZoneFormat; money: Money; onOpen: (invoice: Invoice) => void }) {
  const { t } = useLocale();
  const at = Date.parse(invoice.issuedAt);
  return (
    // Off-screen cards are not laid out until they scroll near, which keeps a long list of them cheap.
    <li className="[contain-intrinsic-size:auto_9rem] [content-visibility:auto]" data-testid={`invoice-card-${invoice.number}`} data-status={invoice.status}>
      <button
        type="button"
        onClick={() => onOpen(invoice)}
        aria-label={t('adminInvoices.list.openCard', {
          number: invoice.number,
          buyer: invoice.buyer.name ?? t('adminInvoices.list.noBuyer'),
          status: t(`adminInvoices.status.${invoice.status}`),
          total: money(invoice.totals.total),
        })}
        data-testid={`open-invoice-${invoice.number}`}
        className="md-state-layer flex min-h-11 w-full flex-col gap-2 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 text-start"
      >
        <span className="flex items-start justify-between gap-3">
          <InvoiceNumber number={invoice.number} className="min-w-0 break-all text-m3-title-small" />
          <InvoiceStatusChip status={invoice.status} />
        </span>
        <span className="break-words text-m3-body-medium">
          {invoice.buyer.name ?? <span className="text-on-surface-variant">{t('adminInvoices.list.noBuyer')}</span>}
          {invoice.buyer.gstin ? <span className="block font-mono text-m3-body-small tabular-nums text-on-surface-variant">{invoice.buyer.gstin}</span> : null}
        </span>
        <span className="flex items-end justify-between gap-3 text-m3-body-medium">
          <time dateTime={invoice.issuedAt} className="flex min-w-0 flex-col text-on-surface-variant">
            <span>
              {fmt.date(at)}, {fmt.time(at)}
            </span>
            <span className="font-mono text-m3-body-small tabular-nums">{t('adminInvoices.list.orderRef', { number: invoice.orderNumber })}</span>
          </time>
          <span className="flex shrink-0 flex-col items-end gap-1 tabular-nums">
            <span className={`text-m3-title-medium ${figure(invoice)}`}>{money(invoice.totals.total)}</span>
            <span className="text-m3-body-small text-on-surface-variant">
              {t('adminInvoices.list.gstAmount', { amount: money(invoiceTax(invoice)) })} · {taxKind(invoice) === 'inter' ? t('adminInvoices.list.igst') : t('adminInvoices.list.cgstSgst')}
            </span>
          </span>
        </span>
      </button>
    </li>
  );
});

/** The narrow layout: one card per invoice, the whole card opens it. */
export function InvoicesCards({ invoices, fmt, money, onOpen }: { invoices: Invoice[]; fmt: ZoneFormat; money: Money; onOpen: (invoice: Invoice) => void }) {
  const { t } = useLocale();
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0" aria-label={t('adminInvoices.list.listCaption')} data-testid="invoices-card-view">
      {invoices.map((i) => (
        <Card key={i.id} invoice={i} fmt={fmt} money={money} onOpen={onOpen} />
      ))}
    </ul>
  );
}

const BLOCK = 'rounded-m3-xs bg-surface-container-high';

/** Placeholders the shape of the real thing while the first answer is on its way. */
export function InvoicesSkeleton({ wide }: { wide: boolean }) {
  const { t } = useLocale();
  const rows = Array.from({ length: wide ? 8 : 5 }, (_, i) => i);
  return (
    <div role="status" aria-live="polite" data-testid="invoices-skeleton" className="flex flex-col gap-3">
      <span className="sr-only">{t('adminInvoices.list.loadingInvoices')}</span>
      {wide ? (
        <div className="overflow-hidden rounded-m3-lg border border-outline-variant bg-surface-container-low">
          {rows.map((i) => (
            <div key={i} className="flex items-center gap-4 border-b border-outline-variant px-3 py-4 last:border-b-0">
              <div className={`${BLOCK} h-4 w-36`} />
              <div className={`${BLOCK} h-4 w-24`} />
              <div className={`${BLOCK} h-4 flex-1`} />
              <div className={`${BLOCK} h-4 w-20`} />
              <div className={`${BLOCK} h-4 w-16`} />
              <div className={`${BLOCK} h-4 w-20`} />
              <div className={`${BLOCK} h-6 w-20`} />
            </div>
          ))}
        </div>
      ) : (
        rows.map((i) => (
          <div key={i} className="flex flex-col gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4">
            <div className="flex justify-between gap-3">
              <div className={`${BLOCK} h-5 w-36`} />
              <div className={`${BLOCK} h-6 w-20`} />
            </div>
            <div className={`${BLOCK} h-4 w-3/5`} />
            <div className="flex justify-between gap-3">
              <div className={`${BLOCK} h-4 w-32`} />
              <div className={`${BLOCK} h-4 w-16`} />
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export function InvoicesEmpty({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  const { t } = useLocale();
  return (
    <div className="flex flex-col items-center gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low px-4 py-12 text-center" data-testid="invoices-empty">
      <EntIcon name="receipt_long" size={40} className="text-on-surface-variant" />
      <p className="m-0 text-m3-title-medium">{filtered ? t('adminInvoices.list.emptyFiltered') : t('adminInvoices.list.emptyNone')}</p>
      <p className="m-0 max-w-sm text-m3-body-medium text-on-surface-variant">{filtered ? t('adminInvoices.list.emptyFilteredBody') : t('adminInvoices.list.emptyNoneBody')}</p>
      {filtered ? (
        <EntButton variant="tonal" icon="filter_alt_off" onClick={onClear} sx={{ minHeight: px44 }} data-testid="invoices-empty-clear">
          {t('adminInvoices.list.clear')}
        </EntButton>
      ) : null}
    </div>
  );
}

export function InvoicesError({ onRetry }: { onRetry: () => void }) {
  const { t } = useLocale();
  return (
    <div role="alert" data-testid="invoices-error" className="flex flex-col items-start gap-3 rounded-m3-lg bg-error-container p-6 text-on-error-container">
      <div className="flex items-center gap-3">
        <EntIcon name="error" size={24} />
        <h2 className="m-0 text-m3-title-medium">{t('adminInvoices.list.errorTitle')}</h2>
      </div>
      <p className="m-0 text-m3-body-medium">{t('adminInvoices.list.errorBody')}</p>
      <EntButton variant="tonal" icon="refresh" onClick={onRetry} sx={{ minHeight: px44 }} data-testid="invoices-retry">
        {t('common.retry')}
      </EntButton>
    </div>
  );
}
