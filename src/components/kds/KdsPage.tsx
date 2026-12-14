'use client';

import * as React from 'react';
import { EntButton, EntSnackbar, useWindowSizeClass } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { KitchenHistoryService, KitchenSnapshot, Order, WaiterCall } from '@/lib/services/types';
import { FoodLoader } from '@/components/ui/FoodLoader';
import { LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { tableLabelOf } from '@/components/restaurant/OrderSlip';
import { useRestaurantTheming } from '@/components/guest/useRestaurantTheming';
import { useStaff } from '@/components/staff/StaffProvider';
import { KdsBoard } from './KdsBoard';
import { KdsHeader, type KdsView } from './KdsHeader';
import { KdsHistoryAnalytics } from './KdsHistoryAnalytics';
import { KdsOrderDetailSheet } from './KdsOrderDetailSheet';
import { WaiterAlertBanner } from './WaiterAlertBanner';
import { NEXT_STEP, columnOf, matchesQuery, type KdsFilter } from './kds-utils';
import { useArrivalChime, useChimePreference } from './useChime';
import { useStableCallback } from './useStableCallback';

/** Without a first snapshot after this long the screen says it cannot reach the kitchen service. */
const LOAD_TIMEOUT_MS = 12_000;

type Phase = 'loading' | 'ready' | 'error';

const SNACK_STATUS = {
  accepted: 'kds.snack.accepted',
  preparing: 'kds.snack.preparing',
  ready: 'kds.snack.ready',
  completed: 'kds.snack.completed',
  cancelled: 'kds.snack.cancelled',
} as const;

/**
 * The kitchen display. This container owns the data (one subscription to the kitchen service), the view, the search and the
 * filter; the header, the board, the detail sheet, the waiter alerts and the history are presentational pieces around it.
 */
export function KdsPage() {
  const { t, locale } = useLocale();
  const { session, restaurant, services, signOut } = useStaff();
  useRestaurantTheming(restaurant);
  const compact = useWindowSizeClass() === 'compact';

  const [snapshot, setSnapshot] = React.useState<KitchenSnapshot | null>(null);
  const [phase, setPhase] = React.useState<Phase>('loading');
  const [attempt, setAttempt] = React.useState(0);
  const [view, setView] = React.useState<KdsView>('board');
  const [query, setQuery] = React.useState('');
  const [filter, setFilter] = React.useState<KdsFilter>('all');
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [busyIds, setBusyIds] = React.useState<ReadonlySet<string>>(new Set());
  const [snack, setSnack] = React.useState({ open: false, message: '' });
  const [chime, setChime] = useChimePreference();
  const lastSeen = React.useRef(Date.now());

  const kitchen = services?.kitchen;

  React.useEffect(() => {
    if (!restaurant || !kitchen) return;
    setPhase('loading');
    setSnapshot(null);
    lastSeen.current = Date.now();
    const stop = kitchen.watch(restaurant, (next) => {
      lastSeen.current = Date.now();
      setSnapshot(next);
      setPhase('ready');
    });
    const giveUp = window.setTimeout(() => setPhase((p) => (p === 'loading' ? 'error' : p)), LOAD_TIMEOUT_MS);
    return () => {
      stop();
      window.clearTimeout(giveUp);
    };
  }, [restaurant, kitchen, attempt]);

  useArrivalChime(snapshot, chime);

  // A kitchen service that keeps closed orders out of the live board (the incremental one) loads them when the History view opens; the others have no such method.
  const historyLoader = (kitchen as Partial<KitchenHistoryService> | undefined)?.loadHistory;
  React.useEffect(() => {
    if (view !== 'history' || !restaurant || !kitchen || !historyLoader) return;
    void historyLoader.call(kitchen, restaurant);
    // `attempt` starts a new subscription, which has to be asked again.
  }, [view, restaurant, kitchen, historyLoader, attempt]);

  // A message that names the order, shown for a few seconds. The snackbar's own dismiss button is a 24px target, so the page
  // closes it on a timer instead and passes no close handler.
  const say = React.useCallback((message: string) => {
    setSnack({ open: true, message });
  }, []);
  React.useEffect(() => {
    if (!snack.open) return;
    const id = window.setTimeout(() => setSnack((s) => ({ ...s, open: false })), 4000);
    return () => window.clearTimeout(id);
  }, [snack]);

  const searched = React.useMemo(
    () => (snapshot?.active ?? []).filter((o) => matchesQuery(o, query, locale, tableLabelOf(t, o))),
    [snapshot, query, locale, t],
  );
  const counts = React.useMemo<Record<KdsFilter, number>>(
    () => ({
      all: searched.length,
      new: searched.filter((o) => columnOf(o.status) === 'new').length,
      progress: searched.filter((o) => columnOf(o.status) === 'progress').length,
      ready: searched.filter((o) => columnOf(o.status) === 'ready').length,
    }),
    [searched],
  );
  const boardOrders = React.useMemo(() => (filter === 'all' ? searched : searched.filter((o) => columnOf(o.status) === filter)), [searched, filter]);
  const closedShown = React.useMemo(
    () => (snapshot?.history ?? []).filter((o) => matchesQuery(o, query, locale, tableLabelOf(t, o))),
    [snapshot, query, locale, t],
  );
  const selected = React.useMemo(
    () => (selectedId && snapshot ? [...snapshot.active, ...snapshot.history].find((o) => o.id === selectedId) ?? null : null),
    [selectedId, snapshot],
  );

  const work = React.useCallback(async (id: string, job: () => Promise<void>, onDone?: string, onFail?: string) => {
    setBusyIds((ids) => new Set(ids).add(id));
    try {
      await job();
      if (onDone) say(onDone);
    } catch {
      if (onFail) say(onFail);
    } finally {
      setBusyIds((ids) => {
        const next = new Set(ids);
        next.delete(id);
        return next;
      });
    }
  }, [say]);

  // The handlers the tickets and the sheet receive keep one identity for the life of the page (they always run the latest code), so a ticket
  // that did not change is not redrawn when the page is: its memo holds.
  const setStatus = (order: Order, status: keyof typeof SNACK_STATUS) => {
    if (!restaurant || !kitchen) return;
    void work(
      order.id,
      () => kitchen.setStatus(restaurant, order.id, status),
      t(SNACK_STATUS[status], { number: order.number }),
      t('kds.snack.failed', { number: order.number }),
    );
  };

  const advance = useStableCallback((order: Order) => {
    const step = NEXT_STEP[order.status];
    if (!step || busyIds.has(order.id)) return;
    setStatus(order, step.to);
    if (step.to === 'completed') setSelectedId(null);
  });

  const cancel = useStableCallback((order: Order) => {
    setStatus(order, 'cancelled');
    setSelectedId(null);
  });

  const acknowledge = useStableCallback((call: WaiterCall) => {
    if (restaurant && kitchen) void kitchen.acknowledgeWaiter(restaurant, call.id);
  });

  const hold = useStableCallback((order: Order, onHold: boolean) => {
    if (restaurant && kitchen) void work(order.id, () => kitchen.setHold(restaurant, order.id, onHold));
  });

  const toggle = useStableCallback((order: Order, itemId: string) => {
    if (restaurant && kitchen) void kitchen.toggleChecked(restaurant, order.id, itemId);
  });

  const open = React.useCallback((order: Order) => setSelectedId(order.id), []);
  const closeSheet = React.useCallback(() => setSelectedId(null), []);
  const clearFilters = React.useCallback(() => {
    setQuery('');
    setFilter('all');
  }, []);

  if (!restaurant || !kitchen) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-4 bg-surface p-6 text-on-surface" data-testid="kds-no-restaurant">
        <h1 className="m-0 text-m3-headline-small">{t('kds.noRestaurant.title')}</h1>
        <p className="m-0 text-m3-body-large text-on-surface-variant">{t('kds.noRestaurant.body')}</p>
        <EntButton variant="tonal" icon="logout" onClick={() => void signOut()} sx={{ minHeight: (theme: any) => theme.spacing(11) }}>
          {t('kds.header.signOut')}
        </EntButton>
      </main>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-on-surface" data-testid="kds-page">
      <a
        href="#kds-main"
        className="absolute left-4 top-2 z-snackbar -translate-y-20 rounded-m3-sm bg-inverse-surface px-4 py-3 text-m3-label-large text-inverse-on-surface focus:translate-y-0"
      >
        {t('common.skipToContent')}
      </a>

      <div className="bg-surface m3-medium:sticky m3-medium:top-0 m3-medium:z-app-bar">
        <KdsHeader
          restaurant={restaurant}
          canOpenAdmin={session.role === 'owner' || session.role === 'manager'}
          view={view}
          onView={setView}
          query={query}
          onQuery={setQuery}
          filter={filter}
          onFilter={setFilter}
          counts={counts}
          chime={chime}
          onChime={setChime}
          lastSeen={lastSeen}
          onSignOut={() => void signOut()}
        />
        <WaiterAlertBanner calls={snapshot?.waiterCalls ?? []} onAcknowledge={acknowledge} />
      </div>

      <main id="kds-main" className="mx-auto w-full max-w-screen-2xl flex-1 px-4 pb-12 pt-4 m3-medium:px-6">
        <h1 className="sr-only">{t('kds.title')}</h1>

        {phase === 'loading' ? <FoodLoader fullScreen={false} text={t('common.loading')} /> : null}

        {phase === 'error' ? (
          <section className="flex flex-col items-start gap-3 py-10" data-testid="kds-error">
            <h2 className="m-0 text-m3-headline-small">{t('kds.error.title')}</h2>
            <p className="m-0 max-w-prose text-m3-body-large text-on-surface-variant">{t('kds.error.body')}</p>
            <EntButton icon="refresh" onClick={() => setAttempt((n) => n + 1)} sx={{ minHeight: (theme: any) => theme.spacing(11) }}>
              {t('common.retry')}
            </EntButton>
          </section>
        ) : null}

        {phase === 'ready' && snapshot && view === 'board' ? (
          <div role="tabpanel" aria-label={t('kds.header.board')}>
            <KdsBoard
              orders={boardOrders}
              activeTotal={snapshot.active.length}
              filter={filter}
              busyIds={busyIds}
              onAdvance={advance}
              onOpen={open}
              onClearFilters={clearFilters}
            />
          </div>
        ) : null}

        {phase === 'ready' && snapshot && view === 'history' ? (
          <div role="tabpanel" aria-label={t('kds.header.history')}>
            {snapshot.historyLoaded === false ? (
              <FoodLoader fullScreen={false} text={t('common.loading')} />
            ) : (
              <KdsHistoryAnalytics history={snapshot.history} shown={closedShown} query={query} onOpen={open} />
            )}
          </div>
        ) : null}
      </main>

      {compact ? (
        <footer className="px-4 pb-8">
          <LanguageSwitcher fullWidth />
        </footer>
      ) : null}

      <KdsOrderDetailSheet
        order={selected}
        restaurantName={restaurant.name}
        busy={selected ? busyIds.has(selected.id) : false}
        onClose={closeSheet}
        onAdvance={advance}
        onHold={hold}
        onToggle={toggle}
        onCancel={cancel}
      />

      <EntSnackbar open={snack.open} message={snack.message} />
    </div>
  );
}
