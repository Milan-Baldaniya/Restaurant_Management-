'use client';

import * as React from 'react';
import type { AdminService, Order, OrderFilters, RestaurantInfo } from '@/lib/services/types';
import { csvBlob } from './csv';
import { EXPORT_MAX_ROWS, EXPORT_PAGE_SIZE, PAGE_SIZE } from './orders-model';

export type ExportState =
  | { phase: 'idle' }
  | { phase: 'running'; loaded: number; total: number | null }
  | { phase: 'done'; count: number; total: number }
  | { phase: 'empty' }
  | { phase: 'cancelled' }
  | { phase: 'failed' };

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // The browser has read the blob by the time the click returns; the delay only keeps slow browsers safe.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Exports the orders the current filters match, in pages of up to 200, to at most 5,000 rows, then hands the browser a CSV file.
 * It can be cancelled at any moment (nothing is downloaded then) and it stops quietly if the screen goes away.
 *
 * `pageSize` is the screen's own page size: normally the default (so export pages are the full 200), and smaller only when a
 * smaller page size was asked for in the address (the tests' hook), in which case export pages follow it so paging can be seen.
 */
export function useOrdersExport(admin: AdminService, restaurant: RestaurantInfo, build: () => OrderFilters, filename: () => string, pageSize: number) {
  const [state, setState] = React.useState<ExportState>({ phase: 'idle' });
  // Each run has its own number; a cancelled or abandoned run sees that it is no longer the current one.
  const run = React.useRef(0);
  const buildRef = React.useRef(build);
  buildRef.current = build;
  const nameRef = React.useRef(filename);
  nameRef.current = filename;

  const start = React.useCallback(async () => {
    const mine = ++run.current;
    const alive = () => run.current === mine;
    setState({ phase: 'running', loaded: 0, total: null });
    const perPage = pageSize !== PAGE_SIZE ? pageSize : EXPORT_PAGE_SIZE;
    const rows: Order[] = [];
    let total = 0;
    try {
      let before: OrderFilters['before'] = null;
      for (;;) {
        const page = await admin.orders.search(restaurant, { ...buildRef.current(), limit: perPage, before });
        if (!alive()) return;
        total = page.summary.orders;
        rows.push(...page.orders);
        if (rows.length > EXPORT_MAX_ROWS) rows.length = EXPORT_MAX_ROWS;
        setState({ phase: 'running', loaded: rows.length, total: Math.min(total, EXPORT_MAX_ROWS) });
        if (rows.length >= EXPORT_MAX_ROWS || !page.hasMore || page.orders.length === 0) break;
        const last = page.orders[page.orders.length - 1];
        before = { createdAt: last.createdAt, id: last.id };
        // Let the screen paint the progress and hear a click on Cancel between pages, however quickly pages arrive.
        await new Promise((resolve) => window.setTimeout(resolve, 0));
        if (!alive()) return;
      }
      if (!alive()) return;
      if (rows.length === 0) return setState({ phase: 'empty' });
      download(csvBlob(rows), nameRef.current());
      setState({ phase: 'done', count: rows.length, total });
    } catch {
      if (alive()) setState({ phase: 'failed' });
    }
  }, [admin, restaurant, pageSize]);

  const cancel = React.useCallback(() => {
    run.current++;
    setState({ phase: 'cancelled' });
  }, []);

  const dismiss = React.useCallback(() => setState({ phase: 'idle' }), []);

  // Leaving the screen ends a run in progress.
  React.useEffect(
    () => () => {
      run.current++;
    },
    [],
  );

  return { state, start, cancel, dismiss };
}
