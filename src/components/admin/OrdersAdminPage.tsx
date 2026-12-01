'use client';

import * as React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { EntButton, EntIcon, EntIconButton, useWindowSizeClass } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { Order } from '@/lib/services/types';
import { AdminPage } from './AdminPage';
import { useVenue } from './venue/useVenue';
import { useToast } from './orders/FilterFields';
import { OrderDetail } from './orders/OrderDetail';
import { OrdersExportPanel } from './orders/OrdersExportPanel';
import { OrdersFilterBar } from './orders/OrdersFilterBar';
import { OrdersCards, OrdersEmpty, OrdersError, OrdersSkeleton, OrdersTable } from './orders/OrdersResults';
import { useNow, useOrdersList, useVenueFacts } from './orders/hooks';
import { EMPTY_FILTERS, hasActiveFilters, parseFilters, rangeBounds, searchKey, serializeFilters, toServiceFilters, type UrlFilters } from './orders/orders-model';
import { browserZone, dayKey, zoneFormat } from './orders/time';
import { useOrdersExport } from './orders/useOrdersExport';

const px44 = (theme: any) => theme.spacing(11);
const SEARCH_DEBOUNCE_MS = 300;
/** The address parameters this screen owns; any other (the language, say) is left as it is. */
const OWN_PARAMS = ['range', 'from', 'to', 'status', 'payment', 'table', 'q', 'pageSize'];

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // No clipboard permission (an insecure page, an embedded frame): the old way still works from a click.
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** Order history and search. The filters are the address: share the link, reload, or press Back, and the same orders come up. */
function OrdersScreen() {
  const { t, locale, currency, number } = useLocale();
  const { restaurant, admin } = useVenue();
  const pathname = usePathname();
  const search = useSearchParams();
  const sizeClass = useWindowSizeClass();
  const wide = sizeClass === 'expanded' || sizeClass === 'large' || sizeClass === 'xlarge';
  const { show, toast } = useToast();

  const facts = useVenueFacts(admin, restaurant, { tables: true });
  const zone = facts?.zone ?? browserZone();
  const now = useNow();
  const fmt = React.useMemo(() => zoneFormat(locale, zone), [locale, zone]);

  const filters = React.useMemo(() => parseFilters(new URLSearchParams(search.toString())), [search]);

  // The address is written in place (no history entry per keystroke or chip), and the screen reads it back from there.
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

  const ready = facts !== null;
  const { state, loadMore, refresh } = useOrdersList(admin, restaurant, ready, searchKey(filters, zone), () => toServiceFilters(filters, zone));

  // ── The order open in the detail view ───────────────────────────────────────────────────────────────────────────────
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const lastSeen = React.useRef<Order | null>(null);
  const [advancing, setAdvancing] = React.useState(false);
  const index = selectedId ? state.orders.findIndex((o) => o.id === selectedId) : -1;
  const selected = index >= 0 ? state.orders[index] : selectedId && lastSeen.current?.id === selectedId ? lastSeen.current : null;
  if (index >= 0) lastSeen.current = state.orders[index];

  React.useEffect(() => {
    // "Next" on the last loaded order fetched another page; step onto its first order once it has arrived.
    if (!advancing) return;
    if (state.more === 'error') return setAdvancing(false);
    if (index >= 0 && index + 1 < state.orders.length) {
      setSelectedId(state.orders[index + 1].id);
      setAdvancing(false);
    }
  }, [advancing, index, state.orders, state.more]);

  const stepNext = () => {
    if (index < 0) return;
    if (index + 1 < state.orders.length) return setSelectedId(state.orders[index + 1].id);
    if (state.hasMore) {
      setAdvancing(true);
      void loadMore();
    }
  };
  const stepPrevious = () => {
    if (index > 0) setSelectedId(state.orders[index - 1].id);
  };
  const copyNumber = async (order: Order) => {
    show((await copyText(`#${order.number}`)) ? t('adminOrders.orders.detail.copied', { number: order.number }) : t('adminOrders.orders.detail.copyFailed'));
  };

  // ── Export ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  const exportName = () => {
    const { from, to } = rangeBounds(filters, zone);
    const first = from === null ? 'start' : dayKey(from, zone);
    const last = to === null ? dayKey(Date.now(), zone) : dayKey(to - 1, zone);
    return `orders-${restaurant.slug}-${first}-to-${last}.csv`;
  };
  const exporter = useOrdersExport(admin, restaurant, () => toServiceFilters(filters, zone), exportName, filters.pageSize);

  const loading = state.status === 'loading';
  const firstLoad = loading && state.orders.length === 0 && state.summary === null;
  const filtered = hasActiveFilters(filters) || searchText.trim() !== '';
  const summary = state.summary;

  return (
    <AdminPage
      description={t('adminOrders.orders.description')}
      actions={
        <EntButton
          variant="outlined"
          icon="download"
          onClick={() => void exporter.start()}
          disabled={!ready || exporter.state.phase === 'running'}
          sx={{ minHeight: px44 }}
          data-testid="orders-export"
        >
          {t('adminOrders.orders.exportCsv')}
        </EntButton>
      }
    >
      <OrdersFilterBar filters={filters} searchText={searchText} onSearchText={setSearchText} onChange={update} onClear={clearAll} tables={facts?.tables ?? []} />

      <OrdersExportPanel state={exporter.state} onCancel={exporter.cancel} onRetry={() => void exporter.start()} onDismiss={exporter.dismiss} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="m-0 min-h-6 min-w-0 flex-1 text-m3-title-medium" data-testid="orders-summary" aria-busy={loading}>
          {summary && state.status !== 'error'
            ? t('adminOrders.orders.summary', {
                orders: summary.orders === 1 ? t('adminOrders.orders.summaryOne', { count: number(1) }) : t('adminOrders.orders.summaryMany', { count: number(summary.orders) }),
                revenue: currency(summary.revenue),
              })
            : null}
        </p>
        <EntIconButton icon="refresh" label={t('adminOrders.orders.refresh')} onClick={refresh} disabled={!ready || loading} sx={{ width: px44, height: px44 }} data-testid="orders-refresh" />
      </div>

      {state.status === 'error' ? (
        <OrdersError onRetry={refresh} />
      ) : firstLoad || !ready ? (
        <OrdersSkeleton wide={wide} />
      ) : state.orders.length === 0 ? (
        <OrdersEmpty filtered={filtered} onClear={clearAll} />
      ) : (
        <div className={loading ? 'opacity-60' : undefined} aria-busy={loading} data-testid="orders-results">
          {wide ? <OrdersTable orders={state.orders} fmt={fmt} now={now} onOpen={(o) => setSelectedId(o.id)} /> : <OrdersCards orders={state.orders} fmt={fmt} now={now} onOpen={(o) => setSelectedId(o.id)} />}

          <div className="flex flex-col items-center gap-3 pt-4">
            <p className="m-0 text-m3-body-medium text-on-surface-variant tabular-nums" data-testid="orders-shown">
              {t('adminOrders.orders.shown', { shown: number(state.orders.length), total: number(summary?.orders ?? state.orders.length) })}
            </p>
            {state.more === 'error' ? (
              <p role="alert" className="m-0 flex items-center gap-2 text-m3-body-medium text-error">
                <EntIcon name="error" size={20} />
                {t('adminOrders.orders.moreFailed')}
              </p>
            ) : null}
            {state.hasMore ? (
              <EntButton variant="tonal" icon="keyboard_arrow_down" loading={state.more === 'loading'} onClick={() => void loadMore()} sx={{ minHeight: px44 }} data-testid="orders-load-more">
                {state.more === 'loading' ? t('adminOrders.orders.loadingMore') : t('adminOrders.orders.loadMore')}
              </EntButton>
            ) : null}
          </div>
        </div>
      )}

      {selected ? (
        <OrderDetail
          order={selected}
          index={Math.max(index, 0)}
          count={state.orders.length}
          canPrevious={index > 0}
          canNext={index >= 0 && (index + 1 < state.orders.length || state.hasMore)}
          loadingNext={advancing}
          onPrevious={stepPrevious}
          onNext={stepNext}
          onCopy={() => void copyNumber(selected)}
          onClose={() => setSelectedId(null)}
          restaurant={restaurant}
          fmt={fmt}
        />
      ) : null}

      {toast}
    </AdminPage>
  );
}

export function OrdersAdminPage() {
  // The screen reads the address, which Next asks to be read inside a Suspense boundary.
  return (
    <React.Suspense
      fallback={
        <AdminPage>
          <OrdersSkeleton wide={false} />
        </AdminPage>
      }
    >
      <OrdersScreen />
    </React.Suspense>
  );
}
