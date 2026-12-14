'use client';

import * as React from 'react';
import { useStaff } from '@/components/staff/StaffProvider';
import { subscribeDb } from '@/lib/demo/events';
import type { AdminTable, AuditEntry, Order, OrderFilters, OrderPage, RestaurantInfo, StaffMember, AdminService } from '@/lib/services/types';
import { browserZone, usableZone } from './time';

/** The current time, refreshed every `everyMs`, so "5 minutes ago" keeps up without a reload. */
export function useNow(everyMs = 30_000): number {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(id);
  }, [everyMs]);
  return now;
}

/** What the screens need to know about the restaurant besides its orders: the zone its days are read in, its tables and its team. */
export interface VenueFacts {
  zone: string;
  tables: AdminTable[];
  staff: StaffMember[];
}

/**
 * Loads the restaurant's time zone (from its settings), tables and team in parallel. A part that fails to load is left out, not
 * fatal: the zone falls back to the browser's and the pickers to what is known.
 */
export function useVenueFacts(admin: AdminService, restaurant: RestaurantInfo, wanted: { tables?: boolean; staff?: boolean } = {}): VenueFacts | null {
  const [facts, setFacts] = React.useState<VenueFacts | null>(null);
  const wantTables = wanted.tables ?? false;
  const wantStaff = wanted.staff ?? false;
  // The time zone the staff start-up already read (STAFF_BOOT_CACHE); null when it is not known or may be out of date, and then it is asked for here as always.
  const { knownTimezone } = useStaff();

  React.useEffect(() => {
    let cancelled = false;
    setFacts(null);
    const known = knownTimezone();
    void (async () => {
      const [settings, tables, staff] = await Promise.all([
        known ? Promise.resolve(null) : admin.settings.get(restaurant).catch(() => null),
        wantTables ? admin.tables.list(restaurant).catch(() => []) : Promise.resolve([] as AdminTable[]),
        wantStaff ? admin.staff.list(restaurant).catch(() => []) : Promise.resolve([] as StaffMember[]),
      ]);
      if (!cancelled) setFacts({ zone: usableZone(known ?? settings?.timezone ?? browserZone()), tables, staff });
    })();
    return () => {
      cancelled = true;
    };
  }, [admin, restaurant, wantTables, wantStaff, knownTimezone]);

  return facts;
}

export interface OrdersListState {
  orders: Order[];
  hasMore: boolean;
  summary: OrderPage['summary'] | null;
  /** `loading` is a first load or a new search; the previous rows stay on screen (dimmed) until the new ones arrive. */
  status: 'loading' | 'ready' | 'error';
  more: 'idle' | 'loading' | 'error';
}

const INITIAL: OrdersListState = { orders: [], hasMore: false, summary: null, status: 'loading', more: 'idle' };

/**
 * The order list behind the screen: one search at a time, newest first, extended with "Load more" by the keyset cursor (the
 * `createdAt` and `id` of the last order shown). A search that is no longer wanted when its answer arrives is dropped.
 *
 * `build` makes the filters when a search starts, so "today" means the day it is then. `key` changes when the person changes a
 * filter; that starts a new search.
 */
export function useOrdersList(admin: AdminService, restaurant: RestaurantInfo, enabled: boolean, key: string, build: () => OrderFilters) {
  const [state, setState] = React.useState<OrdersListState>(INITIAL);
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
    admin.orders
      .search(restaurant, buildRef.current())
      .then((page) => {
        if (mine !== ticket.current) return;
        lastLoadedAt.current = Date.now();
        setState({ orders: page.orders, hasMore: page.hasMore, summary: page.summary, status: 'ready', more: 'idle' });
      })
      .catch(() => {
        if (mine === ticket.current) setState((s) => ({ ...s, status: 'error' }));
      });
  }, [admin, restaurant]);

  const loadMore = React.useCallback(async (): Promise<boolean> => {
    const current = stateRef.current;
    const last = current.orders[current.orders.length - 1];
    if (!last || !current.hasMore || current.more === 'loading' || current.status !== 'ready') return false;
    const mine = ticket.current;
    setState((s) => ({ ...s, more: 'loading' }));
    try {
      const page = await admin.orders.search(restaurant, { ...buildRef.current(), before: { createdAt: last.createdAt, id: last.id } });
      if (mine !== ticket.current) return false;
      setState((s) => {
        const seen = new Set(s.orders.map((o) => o.id));
        return { ...s, orders: [...s.orders, ...page.orders.filter((o) => !seen.has(o.id))], hasMore: page.hasMore, summary: page.summary, more: 'idle' };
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

  // Keep a short list fresh: the demo's orders move along with the clock and a live kitchen moves them too. Only a list that is
  // still on its first page is replaced, so paging is never undone under someone's hands.
  React.useEffect(() => {
    if (!enabled) return;
    const refreshIfShort = () => {
      const s = stateRef.current;
      if (s.status !== 'ready' || s.more !== 'idle') return;
      if (s.orders.length > buildRef.current().limit!) return;
      if (Date.now() - lastLoadedAt.current < 10_000) return;
      search();
    };
    const onVisible = () => document.visibilityState === 'visible' && refreshIfShort();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', refreshIfShort);
    const off = subscribeDb(refreshIfShort);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', refreshIfShort);
      off();
    };
  }, [enabled, search]);

  return { state, loadMore, refresh: search };
}

export interface ActivityState {
  entries: AuditEntry[];
  /** There may be older entries. Known only from a full page coming back. */
  hasMore: boolean;
  status: 'loading' | 'ready' | 'error';
  more: 'idle' | 'loading' | 'error';
}

/**
 * Same-instant entries (a bulk edit is one transaction, so one timestamp) must not fall into the gap between two pages. The log is
 * paged by time alone, so the next page starts one millisecond after the last entry shown and the entries already shown are dropped
 * by id. If that returns nothing new it falls back to the strict cursor, so paging always moves forward.
 */
function nextCursor(last: AuditEntry): string {
  const ms = Date.parse(last.at);
  return Number.isFinite(ms) ? new Date(ms + 1).toISOString() : last.at;
}

export function useActivity(admin: AdminService, restaurant: RestaurantInfo, pageSize = 50) {
  const [state, setState] = React.useState<ActivityState>({ entries: [], hasMore: false, status: 'loading', more: 'idle' });
  const stateRef = React.useRef(state);
  stateRef.current = state;
  const ticket = React.useRef(0);

  const load = React.useCallback(() => {
    const mine = ++ticket.current;
    setState({ entries: [], hasMore: false, status: 'loading', more: 'idle' });
    admin.audit
      .list(restaurant, { limit: pageSize })
      .then((entries) => {
        if (mine === ticket.current) setState({ entries, hasMore: entries.length >= pageSize, status: 'ready', more: 'idle' });
      })
      .catch(() => {
        if (mine === ticket.current) setState((s) => ({ ...s, status: 'error' }));
      });
  }, [admin, restaurant, pageSize]);

  const loadMore = React.useCallback(async (): Promise<boolean> => {
    const current = stateRef.current;
    const last = current.entries[current.entries.length - 1];
    if (!last || !current.hasMore || current.more === 'loading' || current.status !== 'ready') return false;
    const mine = ticket.current;
    setState((s) => ({ ...s, more: 'loading' }));
    try {
      const seen = new Set(current.entries.map((e) => e.id));
      let raw = await admin.audit.list(restaurant, { limit: pageSize, before: nextCursor(last) });
      if (raw.every((e) => seen.has(e.id))) raw = await admin.audit.list(restaurant, { limit: pageSize, before: last.at });
      if (mine !== ticket.current) return false;
      setState((s) => {
        const known = new Set(s.entries.map((e) => e.id));
        // "Full" is judged on what the server sent, before the entries already shown are dropped.
        return { ...s, entries: [...s.entries, ...raw.filter((e) => !known.has(e.id))], hasMore: raw.length >= pageSize, more: 'idle' };
      });
      return true;
    } catch {
      if (mine === ticket.current) setState((s) => ({ ...s, more: 'error' }));
      return false;
    }
  }, [admin, restaurant, pageSize]);

  const dropPending = React.useCallback(() => {
    ticket.current += 1;
  }, []);

  React.useEffect(() => {
    load();
    return dropPending;
  }, [load, dropPending]);

  return { state, loadMore, reload: load };
}
