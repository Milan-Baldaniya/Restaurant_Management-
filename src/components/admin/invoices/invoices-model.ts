// The invoice list's filters: what lives in the address bar, how it becomes a search for the service, and the small pure helpers the
// screen, the spreadsheet export and the invoice view share. Days are the restaurant's own days (see ../orders/time).
import type { Invoice, InvoiceFilters } from '@/lib/services/types';
import { PAGE_SIZE, parsePageSize } from '../orders/orders-model';
import { dayKey, isDayKey, shiftDayKey, startOfDay } from '../orders/time';

export { PAGE_SIZE, EXPORT_PAGE_SIZE, EXPORT_MAX_ROWS } from '../orders/orders-model';

export type RangePreset = 'today' | 'yesterday' | '7d' | '30d' | 'fy' | 'custom';
export const RANGE_PRESETS: RangePreset[] = ['today', 'yesterday', '7d', '30d', 'fy', 'custom'];
export const DEFAULT_RANGE: RangePreset = '30d';

export type StatusFilter = 'issued' | 'cancelled';
export const STATUS_FILTERS: StatusFilter[] = ['issued', 'cancelled'];

/** Everything the filter bar can set. This is the whole state of the screen, and it is exactly what the address carries. */
export interface UrlFilters {
  range: RangePreset;
  /** "YYYY-MM-DD", used by the custom range only. */
  from: string | null;
  to: string | null;
  status: StatusFilter | null;
  q: string;
  /** A smaller page, so paging can be tried with a handful of invoices. Never larger than PAGE_SIZE. */
  pageSize: number;
}

export const EMPTY_FILTERS: UrlFilters = { range: DEFAULT_RANGE, from: null, to: null, status: null, q: '', pageSize: PAGE_SIZE };

/** The address parameters this screen owns; any other (the language, say) is left as it is. */
export const OWN_PARAMS = ['range', 'from', 'to', 'status', 'q', 'pageSize'];

type ParamSource = { get(name: string): string | null };

export function parseFilters(params: ParamSource): UrlFilters {
  const range = params.get('range');
  const status = params.get('status');
  const from = params.get('from');
  const to = params.get('to');
  return {
    range: (RANGE_PRESETS as string[]).includes(range ?? '') ? (range as RangePreset) : DEFAULT_RANGE,
    from: isDayKey(from) ? from : null,
    to: isDayKey(to) ? to : null,
    status: (STATUS_FILTERS as string[]).includes(status ?? '') ? (status as StatusFilter) : null,
    q: (params.get('q') ?? '').slice(0, 80),
    pageSize: parsePageSize(params),
  };
}

/** The query string for a set of filters. Anything left at its default is left out, so a plain visit has a plain address. */
export function serializeFilters(f: UrlFilters): string {
  const p = new URLSearchParams();
  if (f.range !== DEFAULT_RANGE) p.set('range', f.range);
  if (f.range === 'custom') {
    if (f.from) p.set('from', f.from);
    if (f.to) p.set('to', f.to);
  }
  if (f.status) p.set('status', f.status);
  if (f.q.trim()) p.set('q', f.q.trim());
  if (f.pageSize !== PAGE_SIZE) p.set('pageSize', String(f.pageSize));
  return p.toString();
}

/** Are any filters set beyond the default period? (Drives the "Clear filters" action and the empty state's wording.) */
export function hasActiveFilters(f: UrlFilters): boolean {
  return f.range !== DEFAULT_RANGE || f.status !== null || f.q.trim() !== '';
}

/** The first day of the financial year a calendar day falls in: 1 April of this year, or of last year until April comes. */
export function fiscalYearStart(day: string): string {
  const [year, month] = day.split('-').map(Number);
  return `${month >= 4 ? year : year - 1}-04-01`;
}

/** The window a preset covers, as instants: from (included) and to (not included). `null` is open on that side. */
export function rangeBounds(f: Pick<UrlFilters, 'range' | 'from' | 'to'>, zone: string, now = Date.now()): { from: number | null; to: number | null } {
  const today = dayKey(now, zone);
  switch (f.range) {
    case 'today':
      return { from: startOfDay(today, zone), to: null };
    case 'yesterday':
      return { from: startOfDay(shiftDayKey(today, -1), zone), to: startOfDay(today, zone) };
    case '7d':
      return { from: startOfDay(shiftDayKey(today, -6), zone), to: null };
    case '30d':
      return { from: startOfDay(shiftDayKey(today, -29), zone), to: null };
    case 'fy':
      return { from: startOfDay(fiscalYearStart(today), zone), to: null };
    case 'custom': {
      // Typed dates can come the wrong way round; the range is the same either way.
      const [first, last] = f.from && f.to && f.from > f.to ? [f.to, f.from] : [f.from, f.to];
      return {
        from: first ? startOfDay(first, zone) : null,
        // The last day is included whole, so the bound is the start of the day after it.
        to: last ? startOfDay(shiftDayKey(last, 1), zone) : null,
      };
    }
  }
}

/** What to ask the service for. Evaluated when a search starts, so "today" is the day it is then. */
export function toServiceFilters(f: UrlFilters, zone: string, now = Date.now()): InvoiceFilters {
  const { from, to } = rangeBounds(f, zone, now);
  return {
    status: f.status ?? undefined,
    from: from === null ? undefined : new Date(from).toISOString(),
    to: to === null ? undefined : new Date(to).toISOString(),
    query: f.q.trim() || undefined,
    limit: f.pageSize,
  };
}

/** A change in any filter (or the zone the days are read in) starts a new search from the newest invoice. */
export const searchKey = (f: UrlFilters, zone: string) => JSON.stringify({ ...f, zone });

// ── What an invoice says about itself ──────────────────────────────────────────────────────────────────────────────────────────

/** A GSTIN as the database checks it: two digits of state, ten of PAN, an entity digit, "Z" and a check character. */
export const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** The state a GSTIN's first two digits stand for. A code that is not on the list gives `null`. */
const STATE_NAMES: Record<string, string> = {
  '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi',
  '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur',
  '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh',
  '23': 'Madhya Pradesh', '24': 'Gujarat', '25': 'Daman and Diu', '26': 'Dadra and Nagar Haveli and Daman and Diu', '27': 'Maharashtra', '28': 'Andhra Pradesh',
  '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman and Nicobar Islands',
  '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh', '97': 'Other territory', '99': 'Centre jurisdiction',
};
export const stateOfGstin = (gstin: string | null | undefined): { code: string; name: string | null } | null =>
  gstin && gstin.length >= 2 ? { code: gstin.slice(0, 2), name: STATE_NAMES[gstin.slice(0, 2)] ?? null } : null;

export type TaxKind = 'intra' | 'inter';
/** An interstate invoice charges one IGST; any other charges CGST and SGST. The invoice's own figures say which. */
export const taxKind = (invoice: Pick<Invoice, 'totals'>): TaxKind => (invoice.totals.igst > 0 ? 'inter' : 'intra');

/** The tax the invoice charges, whichever kind it is. */
export const invoiceTax = (invoice: Pick<Invoice, 'totals'>) => Math.round((invoice.totals.cgst + invoice.totals.sgst + invoice.totals.igst) * 100) / 100;

/** "Gujarat (24)": where the supply is made. Interstate (an IGST invoice) it is the buyer's state, otherwise the restaurant's. */
export function placeOfSupply(invoice: Invoice): string {
  if (taxKind(invoice) === 'inter') {
    const buyerState = stateOfGstin(invoice.buyer.gstin);
    if (buyerState) return buyerState.name ? `${buyerState.name} (${buyerState.code})` : buyerState.code;
  }
  const code = stateOfGstin(invoice.seller.gstin)?.code;
  return code ? `${invoice.seller.state} (${code})` : invoice.seller.state;
}

/** "INV/26-27/000012" as its three parts, so the screen can set the running number apart. Anything unexpected stays whole. */
export function splitNumber(number: string): { prefix: string; year: string; running: string } | null {
  const parts = number.split('/');
  return parts.length === 3 ? { prefix: parts[0], year: parts[1], running: parts[2] } : null;
}

// ── Errors ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

export const INVOICE_ERRORS = [
  'order-not-completed',
  'business-details-missing',
  'buyer-gstin-invalid',
  'reason-required',
  'forbidden',
  'module-disabled',
  'not-found',
] as const;
export type InvoiceErrorCode = (typeof INVOICE_ERRORS)[number];

/**
 * The stable code a failed call carries, or null for any other failure. A live error is a `ServiceError` whose message is the code
 * the database raised; a row-level-security refusal that arrives only as a Postgres code reads as "forbidden".
 */
export function invoiceErrorCode(error: unknown): InvoiceErrorCode | null {
  const message = error instanceof Error ? error.message : '';
  const found = INVOICE_ERRORS.find((code) => message === code || message.includes(code));
  if (found) return found;
  const pg = error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code ?? '') : '';
  return pg === '42501' ? 'forbidden' : null;
}

/** The file name for an export: "invoices-<slug>-<first day>-to-<last day>.csv". */
export function exportFileName(slug: string, filters: Pick<UrlFilters, 'range' | 'from' | 'to'>, zone: string): string {
  const { from, to } = rangeBounds(filters, zone);
  const first = from === null ? 'start' : dayKey(from, zone);
  const last = to === null ? dayKey(Date.now(), zone) : dayKey(to - 1, zone);
  return `invoices-${slug}-${first}-to-${last}.csv`;
}
