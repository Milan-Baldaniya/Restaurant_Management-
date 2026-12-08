// The order history's filters: what lives in the address bar, how it becomes a search for the service, and the small pure
// helpers the screen and the spreadsheet export share.
import type { Order, OrderFilters, OrderStatus, PaymentMethod } from '@/lib/services/types';
import { dayKey, isDayKey, shiftDayKey, startOfDay } from './time';

export const STATUSES: OrderStatus[] = ['pending', 'accepted', 'preparing', 'ready', 'completed', 'cancelled'];
export const OPEN_STATUSES: OrderStatus[] = ['pending', 'accepted', 'preparing', 'ready'];
export const isOpenOrder = (order: Pick<Order, 'status'>) => OPEN_STATUSES.includes(order.status);

export type RangePreset = 'today' | 'yesterday' | '7d' | '30d' | 'custom';
export const RANGE_PRESETS: RangePreset[] = ['today', 'yesterday', '7d', '30d', 'custom'];
export const DEFAULT_RANGE: RangePreset = '7d';

/** Orders per page when the list asks, never more than this: a page is read by a person, and a phone has to render it. */
export const PAGE_SIZE = 50;
/** Orders per request while exporting, and the most one export holds. */
export const EXPORT_PAGE_SIZE = 200;
export const EXPORT_MAX_ROWS = 5000;

/** Everything the filter bar can set. This is the whole state of the screen, and it is exactly what the address carries. */
export interface UrlFilters {
  range: RangePreset;
  /** "YYYY-MM-DD", used by the custom range only. */
  from: string | null;
  to: string | null;
  status: OrderStatus[];
  payment: PaymentMethod | null;
  table: number | null;
  q: string;
  /** A smaller page, so paging can be tried with a handful of orders. Never larger than PAGE_SIZE. */
  pageSize: number;
}

export const EMPTY_FILTERS: UrlFilters = { range: DEFAULT_RANGE, from: null, to: null, status: [], payment: null, table: null, q: '', pageSize: PAGE_SIZE };

type ParamSource = { get(name: string): string | null };

/**
 * `?pageSize=5` asks for smaller pages (1 to 50). It exists so paging can be seen and tested with a handful of records; it can
 * only ever make a page smaller, so it is harmless to leave in.
 */
export function parsePageSize(params: ParamSource): number {
  const size = Number(params.get('pageSize'));
  return Number.isInteger(size) && size >= 1 && size <= PAGE_SIZE ? size : PAGE_SIZE;
}

export function parseFilters(params: ParamSource): UrlFilters {
  const range = params.get('range');
  const status = (params.get('status') ?? '').split(',').filter((s): s is OrderStatus => (STATUSES as string[]).includes(s));
  const payment = params.get('payment');
  const table = params.get('table');
  const from = params.get('from');
  const to = params.get('to');
  return {
    range: (RANGE_PRESETS as string[]).includes(range ?? '') ? (range as RangePreset) : DEFAULT_RANGE,
    from: isDayKey(from) ? from : null,
    to: isDayKey(to) ? to : null,
    // Always in the order of the chips, so the same choice is always the same address.
    status: STATUSES.filter((s) => status.includes(s)),
    payment: payment === 'cash' || payment === 'upi' ? payment : null,
    table: table !== null && /^\d{1,3}$/.test(table) ? Number(table) : null,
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
  if (f.status.length > 0) p.set('status', f.status.join(','));
  if (f.payment) p.set('payment', f.payment);
  if (f.table !== null) p.set('table', String(f.table));
  if (f.q.trim()) p.set('q', f.q.trim());
  if (f.pageSize !== PAGE_SIZE) p.set('pageSize', String(f.pageSize));
  return p.toString();
}

/** Are any filters set beyond the default week? (Drives the "Clear filters" action and the empty state's wording.) */
export function hasActiveFilters(f: UrlFilters): boolean {
  return f.range !== DEFAULT_RANGE || f.status.length > 0 || f.payment !== null || f.table !== null || f.q.trim() !== '';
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
export function toServiceFilters(f: UrlFilters, zone: string, now = Date.now()): OrderFilters {
  const { from, to } = rangeBounds(f, zone, now);
  return {
    status: f.status.length > 0 ? f.status : undefined,
    from: from === null ? undefined : new Date(from).toISOString(),
    to: to === null ? undefined : new Date(to).toISOString(),
    table: f.table ?? undefined,
    payment: f.payment ?? undefined,
    query: f.q.trim() || undefined,
    limit: f.pageSize,
  };
}

/** A change in any filter (or the zone the days are read in) starts a new search from the newest order. */
export const searchKey = (f: UrlFilters, zone: string) => JSON.stringify({ ...f, zone });

/** "Burger (Large, Extra cheese)": a dish name with its chosen options in brackets; just the name when nothing was chosen. */
export function nameWithOptions(name: string, options: string): string {
  return options ? `${name} (${options})` : name;
}

/**
 * A short line for an order's dishes: "2 × Paneer tikka (Large, Extra butter), Butter naan" and how many more there were. `optionsOf` gives
 * the chosen options of a line as text (`lineOptionsText` in src/lib/ordering/cart-lines.ts: "Large, Extra butter", a combo part with a count above one as "Roti x2"); without it the options are left out.
 */
export function itemsSummary(
  order: Order,
  nameOf: (line: Order['lines'][number]) => string,
  max = 2,
  optionsOf?: (line: Order['lines'][number]) => string,
): { shown: string; more: number } {
  const named = order.lines.map((l) => {
    const name = nameWithOptions(nameOf(l), optionsOf?.(l) ?? '');
    return l.quantity > 1 ? `${l.quantity} × ${name}` : name;
  });
  return { shown: named.slice(0, max).join(', '), more: Math.max(0, named.length - max) };
}
