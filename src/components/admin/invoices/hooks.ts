'use client';

import * as React from 'react';
import { subscribeInvoices } from '@/lib/services/mock/admin-invoices';
import type { AdminService, Invoice, InvoiceFilters, InvoicePage, Order, OrderFilters, RestaurantInfo, RestaurantSettings } from '@/lib/services/types';
import { browserZone, usableZone } from '../orders/time';

/** The business details a tax invoice cannot be issued without; the database refuses with `business-details-missing` otherwise. */
export const hasBusinessDetails = (s: Pick<RestaurantSettings, 'legalName' | 'gstin' | 'addressLine' | 'state'> | null | undefined): boolean =>
  !!(s && s.legalName?.trim() && s.gstin?.trim() && s.addressLine?.trim() && s.state?.trim());

export interface BusinessFacts {
  /** Nothing is known until the first answer (or failure) arrives. */
  loaded: boolean;
  settings: RestaurantSettings | null;
  /** The zone the restaurant's days are read in; the browser's until the settings arrive. */
  zone: string;
  /** `null` when the settings could not be read: the server stays the judge and the screen does not guess. */
  ready: boolean | null;
}

/**
 * The restaurant's settings, as far as invoices care: its time zone and whether its business details are complete. They are read
 * again when the window regains focus, so details saved in Settings in another tab are noticed without a reload.
 */
export function useBusinessFacts(admin: AdminService, restaurant: RestaurantInfo): BusinessFacts {
  const [state, setState] = React.useState<{ loaded: boolean; settings: RestaurantSettings | null }>({ loaded: false, settings: null });
  const ticket = React.useRef(0);

  const load = React.useCallback(() => {
    const mine = ++ticket.current;
    admin.settings
      .get(restaurant)
      .then((settings) => mine === ticket.current && setState({ loaded: true, settings }))
      // A failed re-read keeps what was known; a failed first read leaves the details unknown.
      .catch(() => mine === ticket.current && setState((s) => ({ loaded: true, settings: s.settings })));
  }, [admin, restaurant]);

  React.useEffect(() => {
    load();
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', load);
    return () => {
      ticket.current += 1;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', load);
    };
  }, [load]);

  return {
    loaded: state.loaded,
    settings: state.settings,
    zone: usableZone(state.settings?.timezone ?? browserZone()),
    ready: state.settings ? hasBusinessDetails(state.settings) : null,
  };
}

export interface InvoicesListState {
  invoices: Invoice[];
  hasMore: boolean;
  summary: InvoicePage['summary'] | null;
  /** `loading` is a first load or a new search; the previous rows stay on screen (dimmed) until the new ones arrive. */
  status: 'loading' | 'ready' | 'error';
  more: 'idle' | 'loading' | 'error';
}

const INITIAL: InvoicesListState = { invoices: [], hasMore: false, summary: null, status: 'loading', more: 'idle' };

/**
 * The invoice list behind the screen: one search at a time, newest first, extended with "Load more" by the keyset cursor (the
 * `issuedAt` and `id` of the last invoice shown). A search that is no longer wanted when its answer arrives is dropped.
 *
 * `build` makes the filters when a search starts, so "today" means the day it is then. `key` changes when the person changes a
 * filter; that starts a new search.
 */
export function useInvoicesList(admin: AdminService, restaurant: RestaurantInfo, enabled: boolean, key: string, build: () => InvoiceFilters) {
  const [state, setState] = React.useState<InvoicesListState>(INITIAL);
  const buildRef = React.useRef(build);
  buildRef.current = build;
  const stateRef = React.useRef(state);
  stateRef.current = state;
  // Bumped by every new search and every refresh; an answer for an older one is ignored.
  const ticket = React.useRef(0);
  const lastLoadedAt = React.useRef(0);

  const search = React.useCallback(() => {
    const mine = ++ticket.current;
    setState((s) => ({ ...s, status: 'loading', more: 'idle' }));
    admin.invoices
      .search(restaurant, buildRef.current())
      .then((page) => {
        if (mine !== ticket.current) return;
        lastLoadedAt.current = Date.now();
        setState({ invoices: page.invoices, hasMore: page.hasMore, summary: page.summary, status: 'ready', more: 'idle' });
      })
      .catch(() => {
        if (mine === ticket.current) setState((s) => ({ ...s, status: 'error' }));
      });
  }, [admin, restaurant]);

  const loadMore = React.useCallback(async (): Promise<boolean> => {
    const current = stateRef.current;
    const last = current.invoices[current.invoices.length - 1];
    if (!last || !current.hasMore || current.more === 'loading' || current.status !== 'ready') return false;
    const mine = ticket.current;
    setState((s) => ({ ...s, more: 'loading' }));
    try {
      const page = await admin.invoices.search(restaurant, { ...buildRef.current(), before: { issuedAt: last.issuedAt, id: last.id } });
      if (mine !== ticket.current) return false;
      setState((s) => {
        const seen = new Set(s.invoices.map((i) => i.id));
        return { ...s, invoices: [...s.invoices, ...page.invoices.filter((i) => !seen.has(i.id))], hasMore: page.hasMore, summary: page.summary, more: 'idle' };
      });
      return true;
    } catch {
      if (mine === ticket.current) setState((s) => ({ ...s, more: 'error' }));
      return false;
    }
  }, [admin, restaurant]);

  // Whatever is still on its way when the filters change (or the screen goes) is no longer wanted.
  const dropPending = React.useCallback(() => {
    ticket.current += 1;
  }, []);

  // A new search whenever the filters change.
  React.useEffect(() => {
    if (enabled) search();
    return dropPending;
  }, [enabled, key, search, dropPending]);

  // Keep a short list fresh: another person (or another tab) may issue or cancel an invoice. Only a list that is still on its first
  // page is replaced, so paging is never undone under someone's hands.
  React.useEffect(() => {
    if (!enabled) return;
    const refreshIfShort = () => {
      const s = stateRef.current;
      if (s.status !== 'ready' || s.more !== 'idle') return;
      if (s.invoices.length > buildRef.current().limit!) return;
      if (Date.now() - lastLoadedAt.current < 10_000) return;
      search();
    };
    const onVisible = () => document.visibilityState === 'visible' && refreshIfShort();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', refreshIfShort);
    const off = subscribeInvoices(refreshIfShort);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', refreshIfShort);
      off();
    };
  }, [enabled, search]);

  return { state, loadMore, refresh: search };
}

/**
 * How many of the newest served orders the "Ready to invoice" list looks at, how many invoice pages it compares them with, and the
 * size of every page it asks for (never more than 50 at a time, like the list itself).
 */
export const READY_ORDERS = 100;
const READY_PAGE = 50;
const READY_INVOICE_PAGES = 4;

export interface ReadyState {
  status: 'loading' | 'ready' | 'error';
  /** Served orders with no invoice yet, newest first. */
  orders: Order[];
  /** There are older served orders than the ones looked at. */
  truncated: boolean;
}

/**
 * The newest served orders that have no invoice yet. It looks at the last 100 served orders and at the invoices issued since the
 * oldest of them; an invoice the comparison misses only means an order is offered that already has one, and issuing it again
 * simply returns that invoice. Loaded when the list is opened, not before.
 */
export function useReadyOrders(admin: AdminService, restaurant: RestaurantInfo, enabled: boolean) {
  const [state, setState] = React.useState<ReadyState>({ status: 'loading', orders: [], truncated: false });
  const ticket = React.useRef(0);

  const load = React.useCallback(async () => {
    const mine = ++ticket.current;
    setState((s) => ({ ...s, status: 'loading' }));
    try {
      const served: Order[] = [];
      let truncated = false;
      let after: OrderFilters['before'] = null;
      while (served.length < READY_ORDERS) {
        const page = await admin.orders.search(restaurant, { status: ['completed'], limit: READY_PAGE, before: after });
        if (mine !== ticket.current) return;
        served.push(...page.orders);
        const last = page.orders[page.orders.length - 1];
        truncated = page.hasMore;
        if (!page.hasMore || !last) break;
        after = { createdAt: last.createdAt, id: last.id };
      }

      const invoiced = new Set<string>();
      if (served.length > 0) {
        const oldest = Math.min(...served.map((o) => Date.parse(o.createdAt)));
        let before: InvoiceFilters['before'] = null;
        for (let page = 0; page < READY_INVOICE_PAGES; page += 1) {
          const found = await admin.invoices.search(restaurant, { from: new Date(oldest).toISOString(), limit: READY_PAGE, before });
          if (mine !== ticket.current) return;
          found.invoices.forEach((i) => invoiced.add(i.orderId));
          const last = found.invoices[found.invoices.length - 1];
          if (!found.hasMore || !last) break;
          before = { issuedAt: last.issuedAt, id: last.id };
        }
      }
      setState({ status: 'ready', orders: served.filter((o) => !invoiced.has(o.id)), truncated });
    } catch {
      if (mine === ticket.current) setState((s) => ({ ...s, status: 'error' }));
    }
  }, [admin, restaurant]);

  React.useEffect(() => {
    if (!enabled) return;
    void load();
    return () => {
      ticket.current += 1;
    };
  }, [enabled, load]);

  return { state, reload: load };
}
