'use client';

import * as React from 'react';
import type { AdminService, Invoice, InvoiceFilters, RestaurantInfo } from '@/lib/services/types';
import { csvBlob } from './csv';
import { EXPORT_MAX_ROWS, EXPORT_PAGE_SIZE, PAGE_SIZE } from './invoices-model';

export type ExportState =
  | { phase: 'idle' }
  /** `total` is the count of issued invoices that match, or null when it cannot be known (cancelled invoices are not in it). */
  | { phase: 'running'; loaded: number; total: number | null }
  | { phase: 'done'; count: number; capped: boolean }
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
 * Exports the invoices the current filters match, in pages of up to 200, to at most 5,000 rows, then hands the browser a CSV file.
 * It can be cancelled at any moment (nothing is downloaded then) and it stops quietly if the screen goes away.
 *
 * `pageSize` is the screen's own page size: normally the default (so export pages are the full 200), and smaller only when a
 * smaller page size was asked for in the address (the tests' hook), in which case export pages follow it so paging can be seen.
 */
export function useInvoicesExport(admin: AdminService, restaurant: RestaurantInfo, build: () => InvoiceFilters, filename: () => string, zone: string, pageSize: number) {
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
    const rows: Invoice[] = [];
    let capped = false;
    try {
      let before: InvoiceFilters['before'] = null;
      for (;;) {
        const page = await admin.invoices.search(restaurant, { ...buildRef.current(), limit: perPage, before });
        if (!alive()) return;
        rows.push(...page.invoices);
        const trimmed = rows.length > EXPORT_MAX_ROWS;
        if (trimmed) rows.length = EXPORT_MAX_ROWS;
        capped = page.hasMore || trimmed;
        // The summary leaves cancelled invoices out, so it is a fair total only while it is not smaller than what is already loaded.
        const total = page.summary.count >= rows.length ? Math.min(page.summary.count, EXPORT_MAX_ROWS) : null;
        setState({ phase: 'running', loaded: rows.length, total });
        if (rows.length >= EXPORT_MAX_ROWS || !page.hasMore || page.invoices.length === 0) break;
        const last = page.invoices[page.invoices.length - 1];
        before = { issuedAt: last.issuedAt, id: last.id };
        // Let the screen paint the progress and hear a click on Cancel between pages, however quickly pages arrive.
        await new Promise((resolve) => window.setTimeout(resolve, 0));
        if (!alive()) return;
      }
      if (!alive()) return;
      if (rows.length === 0) return setState({ phase: 'empty' });
      download(csvBlob(rows, zone), nameRef.current());
      setState({ phase: 'done', count: rows.length, capped });
    } catch {
      if (alive()) setState({ phase: 'failed' });
    }
  }, [admin, restaurant, pageSize, zone]);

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
