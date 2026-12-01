// The spreadsheet the owner hands the accountant: one row per invoice, opens in Excel, Numbers and Sheets without a wizard.
// Same file rules as the order export (UTF-8 with a byte-order mark, CRLF, RFC 4180 quoting, formula-looking text defused), and:
//  - the date is the invoice date in the restaurant's own zone ("2026-12-01"), because that is the day the books count it on;
//  - cancelled invoices are listed (their numbers are part of the sequence) with their real amounts and the status "cancelled",
//    so the Status column, not a missing row, says they do not count.
import type { Invoice } from '@/lib/services/types';
import { csvCell } from '../orders/csv';
import { dayKey } from '../orders/time';

export const CSV_COLUMNS = ['Invoice number', 'Date', 'Order number', 'Buyer name', 'Buyer GSTIN', 'Taxable value', 'CGST', 'SGST', 'IGST', 'Total', 'Payment method', 'Status'] as const;

const money = (n: number) => n.toFixed(2);

export function csvRow(invoice: Invoice, zone: string): string {
  return [
    invoice.number,
    dayKey(Date.parse(invoice.issuedAt), zone),
    invoice.orderNumber,
    invoice.buyer.name ?? '',
    invoice.buyer.gstin ?? '',
    money(invoice.totals.taxableValue),
    money(invoice.totals.cgst),
    money(invoice.totals.sgst),
    money(invoice.totals.igst),
    money(invoice.totals.total),
    invoice.paymentMethod,
    invoice.status,
  ]
    .map(csvCell)
    .join(',');
}

export const csvHeader = () => CSV_COLUMNS.map(csvCell).join(',');

/** The whole file as a Blob: the byte-order mark, the header, then a row per invoice. */
export function csvBlob(invoices: Invoice[], zone: string): Blob {
  const lines = [csvHeader(), ...invoices.map((i) => csvRow(i, zone))];
  return new Blob(['\uFEFF', lines.join('\r\n'), '\r\n'], { type: 'text/csv;charset=utf-8' });
}
