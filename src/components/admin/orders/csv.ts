// The spreadsheet the owner downloads: one row per order, opens in Excel, Numbers and Sheets without a wizard.
//  - UTF-8 with a byte-order mark, because Excel otherwise reads Hindi and Gujarati dish names as mojibake.
//  - CRLF line ends and RFC 4180 quoting.
//  - Free text that starts like a formula ("=", "+", "-", "@") is prefixed so a spreadsheet shows it instead of running it.
import { resolveLocalizedText } from '@/i18n/types';
import { lineOptionsText } from '@/lib/ordering/cart-lines';
import type { Order } from '@/lib/services/types';
import { nameWithOptions } from './orders-model';

export const CSV_COLUMNS = ['Order number', 'Placed at', 'Table', 'Status', 'Payment', 'Guest name', 'Guest mobile', 'Items', 'Subtotal', 'Discount', 'GST', 'Total', 'Promo code', 'Instructions'] as const;

const FORMULA_START = /^[=+\-@\t\r]/;

/** One cell, quoted when it needs it. */
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let text = String(value);
  // A plain phone number or amount is not a formula even when it starts with "+" or "-".
  if (FORMULA_START.test(text) && !/^[+-]?[\d\s.]+$/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const money = (n: number) => n.toFixed(2);

/**
 * "2 x Paneer Tikka (Large, Extra butter); 1 x Naan": plain ASCII separators, so it reads the same in every spreadsheet and language. The chosen
 * options (sizes, extras, the parts of a combo) follow the dish in brackets, in English like the name; a part that comes in a number above one says so:
 * "1 x Burger combo (Aloo burger, Chips, Roti x2)".
 */
export function itemsCell(order: Order): string {
  return order.lines.map((l) => `${l.quantity} x ${nameWithOptions(resolveLocalizedText(l.name, 'en'), lineOptionsText(l.options, 'en'))}`).join('; ');
}

export function csvRow(order: Order): string {
  const table = order.table ? (order.table.isParcel ? 'Parcel' : String(order.table.number)) : '';
  return [
    order.number,
    new Date(order.createdAt).toISOString(),
    table,
    order.status,
    order.paymentMethod,
    order.guest?.name ?? '',
    order.guest?.mobile ?? '',
    itemsCell(order),
    money(order.totals.subtotal),
    money(order.totals.discount),
    money(order.totals.tax),
    money(order.totals.total),
    order.promoCode ?? '',
    order.instructions,
  ]
    .map(csvCell)
    .join(',');
}

export const csvHeader = () => CSV_COLUMNS.map(csvCell).join(',');

/** The whole file as a Blob: the byte-order mark, the header, then a row per order. */
export function csvBlob(orders: Order[]): Blob {
  const lines = [csvHeader(), ...orders.map(csvRow)];
  return new Blob(['﻿', lines.join('\r\n'), '\r\n'], { type: 'text/csv;charset=utf-8' });
}
