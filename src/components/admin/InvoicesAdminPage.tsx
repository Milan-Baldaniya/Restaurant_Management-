'use client';

import * as React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { EntButton, EntIcon, EntIconButton, useWindowSizeClass } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { Invoice } from '@/lib/services/types';
import { AdminPage } from './AdminPage';
import { useVenue } from './venue/useVenue';
import { zoneFormat } from './orders/time';
import { BusinessDetailsBanner } from './invoices/BusinessDetailsBanner';
import { InvoiceView } from './invoices/InvoiceView';
import { InvoicesExportPanel } from './invoices/InvoicesExportPanel';
import { InvoicesFilterBar } from './invoices/InvoicesFilterBar';
import { InvoiceSummary, InvoicesCards, InvoicesEmpty, InvoicesError, InvoicesSkeleton, InvoicesTable } from './invoices/InvoicesResults';
import { ReadyToInvoiceDialog } from './invoices/ReadyToInvoiceDialog';
import { useBusinessFacts, useInvoicesList } from './invoices/hooks';
import { EMPTY_FILTERS, OWN_PARAMS, exportFileName, hasActiveFilters, parseFilters, searchKey, serializeFilters, toServiceFilters, type UrlFilters } from './invoices/invoices-model';
import { useMoney } from './invoices/money';
import { useInvoicesExport } from './invoices/useInvoicesExport';

const px44 = (theme: any) => theme.spacing(11);
const SEARCH_DEBOUNCE_MS = 300;

/** The orders screen, searched for one order number over all time, so the order is found however old it is. */
const orderHref = (invoice: Invoice) => `/admin/orders?range=custom&q=${encodeURIComponent(invoice.orderNumber)}`;

/** GST tax invoices. The filters are the address: share the link, reload, or press Back, and the same invoices come up. */
function InvoicesScreen() {
  const { t, locale, number } = useLocale();
  const { restaurant, admin } = useVenue();
  const pathname = usePathname();
  const search = useSearchParams();
  const sizeClass = useWindowSizeClass();
  const wide = sizeClass === 'expanded' || sizeClass === 'large' || sizeClass === 'xlarge';

  const facts = useBusinessFacts(admin, restaurant);
  const zone = facts.zone;
  const fmt = React.useMemo(() => zoneFormat(locale, zone), [locale, zone]);
  const money = useMoney(restaurant.currency);

  const filters = React.useMemo(() => parseFilters(new URLSearchParams(search.toString())), [search]);

  // The address is written in place (no history entry per keystroke or choice), and the screen reads it back from there.
  const writeFilters = React.useCallback(
    (next: UrlFilters) => {
      const params = new URLSearchParams(window.location.search);
      OWN_PARAMS.forEach((p) => params.delete(p));
      const own = serializeFilters(next);
      const query = [params.toString(), own].filter(Boolean).join('&');
      // Null state: Next.js sees the call, copies its own bookkeeping across and tells useSearchParams about the new address.
      window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
    },
    [pathname],
  );
  const update = React.useCallback((patch: Partial<UrlFilters>) => writeFilters({ ...filters, ...patch }), [filters, writeFilters]);

  // The search box keeps what is typed; the address catches up 300 ms after the last keystroke.
  const [searchText, setSearchText] = React.useState(filters.q);
  const committed = React.useRef(filters.q);
  React.useEffect(() => {
    // Back or Forward changed the address: show what it says.
    if (filters.q !== committed.current) {
      committed.current = filters.q;
      setSearchText(filters.q);
    }
  }, [filters.q]);
  React.useEffect(() => {
    if (searchText.trim() === filters.q.trim()) return;
    const id = window.setTimeout(() => {
      committed.current = searchText.trim();
      update({ q: searchText.trim() });
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [searchText, filters.q, update]);

  const clearAll = () => {
    committed.current = '';
    setSearchText('');
    writeFilters({ ...EMPTY_FILTERS, pageSize: filters.pageSize });
  };

  const ready = facts.loaded;
  const { state, loadMore, refresh } = useInvoicesList(admin, restaurant, ready, searchKey(filters, zone), () => toServiceFilters(filters, zone));

  // ── The invoice open in the view, and the list of orders waiting for one ────────────────────────────────────────────
  const [open, setOpen] = React.useState<Invoice | null>(null);
  const [picking, setPicking] = React.useState(false);

  // ── Export ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  const exporter = useInvoicesExport(admin, restaurant, () => toServiceFilters(filters, zone), () => exportFileName(restaurant.slug, filters, zone), zone, filters.pageSize);

  const loading = state.status === 'loading';
  const firstLoad = loading && state.invoices.length === 0 && state.summary === null;
  const filtered = hasActiveFilters(filters) || searchText.trim() !== '';
  const summary = state.summary;

  return (
    <AdminPage
      description={t('adminInvoices.list.description')}
      actions={
        <>
          <EntButton variant="outlined" icon="download" onClick={() => void exporter.start()} disabled={!ready || exporter.state.phase === 'running'} sx={{ minHeight: px44 }} data-testid="invoices-export">
            {t('adminInvoices.list.exportCsv')}
          </EntButton>
          <EntButton variant="filled" icon="post_add" onClick={() => setPicking(true)} disabled={!ready} sx={{ minHeight: px44 }} data-testid="invoices-ready">
            {t('adminInvoices.list.readyToInvoice')}
          </EntButton>
        </>
      }
    >
      {facts.ready === false ? <BusinessDetailsBanner /> : null}

      <InvoicesFilterBar filters={filters} searchText={searchText} onSearchText={setSearchText} onChange={update} onClear={clearAll} />

      <InvoicesExportPanel state={exporter.state} onCancel={exporter.cancel} onRetry={() => void exporter.start()} onDismiss={exporter.dismiss} />

      {state.status === 'error' ? null : <InvoiceSummary summary={summary} loading={loading || !ready} money={money} />}

      {/* The line above the list belongs to the list, so it sits close to it. */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <p role="status" className="m-0 min-h-6 min-w-0 flex-1 text-m3-body-medium text-on-surface-variant tabular-nums" data-testid="invoices-shown" aria-busy={loading}>
            {state.status === 'ready' && state.invoices.length > 0
              ? filters.status === 'issued'
                ? t('adminInvoices.list.shownOf', { shown: number(state.invoices.length), total: number(summary?.count ?? state.invoices.length) })
                : t('adminInvoices.list.shown', { shown: number(state.invoices.length) })
              : null}
          </p>
          <EntIconButton icon="refresh" label={t('adminInvoices.list.refresh')} onClick={refresh} disabled={!ready || loading} sx={{ width: px44, height: px44 }} data-testid="invoices-refresh" />
        </div>

        {state.status === 'error' ? (
          <InvoicesError onRetry={refresh} />
        ) : firstLoad || !ready ? (
          <InvoicesSkeleton wide={wide} />
        ) : state.invoices.length === 0 ? (
          <InvoicesEmpty filtered={filtered} onClear={clearAll} />
        ) : (
          <div className={loading ? 'opacity-60' : undefined} aria-busy={loading} data-testid="invoices-results">
            {wide ? <InvoicesTable invoices={state.invoices} fmt={fmt} money={money} onOpen={setOpen} /> : <InvoicesCards invoices={state.invoices} fmt={fmt} money={money} onOpen={setOpen} />}

            <div className="flex flex-col items-center gap-3 pt-4">
              {state.more === 'error' ? (
                <p role="alert" className="m-0 flex items-center gap-2 text-m3-body-medium text-error">
                  <EntIcon name="error" size={20} />
                  {t('adminInvoices.list.moreFailed')}
                </p>
              ) : null}
              {state.hasMore ? (
                <EntButton variant="tonal" icon="keyboard_arrow_down" loading={state.more === 'loading'} onClick={() => void loadMore()} sx={{ minHeight: px44 }} data-testid="invoices-load-more">
                  {state.more === 'loading' ? t('adminInvoices.list.loadingMore') : t('adminInvoices.list.loadMore')}
                </EntButton>
              ) : null}
            </div>
          </div>
        )}
      </div>

      {picking ? (
        <ReadyToInvoiceDialog
          fmt={fmt}
          businessReady={facts.ready}
          onClose={() => setPicking(false)}
          onIssued={(invoice) => {
            setPicking(false);
            setOpen(invoice);
            refresh();
          }}
        />
      ) : null}

      {open ? (
        <InvoiceView
          invoice={open}
          fmt={fmt}
          currency={restaurant.currency}
          orderHref={orderHref(open)}
          onClose={() => setOpen(null)}
          onChange={(next) => {
            setOpen(next);
            refresh();
          }}
        />
      ) : null}

    </AdminPage>
  );
}

export function InvoicesAdminPage() {
  // The screen reads the address, which Next asks to be read inside a Suspense boundary.
  return (
    <React.Suspense
      fallback={
        <AdminPage>
          <InvoicesSkeleton wide={false} />
        </AdminPage>
      }
    >
      <InvoicesScreen />
    </React.Suspense>
  );
}
