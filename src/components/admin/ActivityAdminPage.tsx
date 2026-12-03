'use client';

import * as React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { isSyntheticAuthEmail, syntheticAuthEmail } from '@/lib/credentials';
import type { AuditEntry } from '@/lib/services/types';
import { AdminPage } from './AdminPage';
import { useVenue } from './venue/useVenue';
import { ActivityDays, ActivityEmpty, ActivityError, ActivitySkeleton, AreaFilter, type FeedDay, type FeedItem } from './orders/ActivityFeed';
import { AREAS, describeEntry, type Area, type DescribeBase } from './orders/activity-sentences';
import { useActivity, useNow, useVenueFacts } from './orders/hooks';
import { parsePageSize } from './orders/orders-model';
import { browserZone, dayKey, shiftDayKey, zoneFormat } from './orders/time';

const px44 = (theme: any) => theme.spacing(11);
/** Runs of reorders closer together than this, from one person, are one line. */
const REORDER_WINDOW_MS = 2 * 60_000;
/** When a filter hides everything on the pages loaded so far, up to this many more pages are fetched on its behalf. */
const AUTO_PAGES = 5;
const INTL_TAG = { en: 'en-IN-u-nu-latn', hi: 'hi-IN-u-nu-latn', gu: 'gu-IN-u-nu-latn' } as const;

const parseAreas = (value: string | null): Area[] => AREAS.filter((a) => (value ?? '').split(',').includes(a));

/** Normalizes a stored actor identifier so synthetic mobile-only auth emails never leak into the activity feed. */
function visibleActor(actor: string | null): string | null {
  if (!actor) return null;
  const trimmed = actor.trim();
  if (isSyntheticAuthEmail(trimmed)) {
    return trimmed.slice('mobile-'.length, 'mobile-'.length + 10);
  }
  return trimmed;
}

/** "Asha" for asha@..., or the first word of the team member's name. */
function firstName(email: string, team: Map<string, string>): string {
  const trimmed = email.trim().toLowerCase();
  const known = team.get(trimmed);
  if (!known && isSyntheticAuthEmail(trimmed)) {
    return trimmed.slice('mobile-'.length, 'mobile-'.length + 10);
  }
  const word = (known ?? email.split('@')[0]).trim().split(/[\s._-]+/)[0] ?? '';
  return word ? word.charAt(0).toUpperCase() + word.slice(1) : email;
}

function ActivityScreen() {
  const { t, locale, currency } = useLocale();
  const { restaurant, admin } = useVenue();
  const pathname = usePathname();
  const search = useSearchParams();
  const facts = useVenueFacts(admin, restaurant, { staff: true });
  const zone = facts?.zone ?? browserZone();
  const now = useNow();
  const fmt = React.useMemo(() => zoneFormat(locale, zone), [locale, zone]);
  const { state, loadMore, reload } = useActivity(admin, restaurant, parsePageSize(search));

  // The chosen areas live in the address, like the order filters do.
  const selected = React.useMemo(() => parseAreas(search.get('area')), [search]);
  const setSelected = (next: Area[]) => {
    const params = new URLSearchParams(window.location.search);
    params.delete('area');
    if (next.length > 0) params.set('area', AREAS.filter((a) => next.includes(a)).join(','));
    const query = params.toString();
    // Null state, so Next.js sees the call and tells useSearchParams about the new address.
    window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
  };
  const toggle = (area: Area) => setSelected(selected.includes(area) ? selected.filter((a) => a !== area) : [...selected, area]);

  const base = React.useMemo<DescribeBase>(() => {
    let list: (items: string[]) => string;
    try {
      const formatter = new Intl.ListFormat(INTL_TAG[locale], { style: 'long', type: 'conjunction' });
      list = (items) => formatter.format(items);
    } catch {
      list = (items) => items.join(', ');
    }
    return { t, currency, date: (iso) => fmt.date(Date.parse(iso)), list };
  }, [t, currency, fmt, locale]);

  const team = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const m of facts?.staff ?? []) {
      if (m.email) map.set(m.email.trim().toLowerCase(), m.name);
      if (m.loginId) map.set(m.loginId.trim().toLowerCase(), m.name);
      if (m.mobile) {
        const mobile = m.mobile.trim().toLowerCase();
        map.set(mobile, m.name);
        try {
          map.set(syntheticAuthEmail(mobile), m.name);
        } catch {
          /* ignore legacy non-10-digit values */
        }
      }
    }
    return map;
  }, [facts]);

  // Every entry as a sentence; the ones nobody did on purpose are dropped and runs of reorders become one line.
  const items = React.useMemo(() => {
    const out: FeedItem[] = [];
    for (const entry of state.entries as AuditEntry[]) {
      const at = Date.parse(entry.at);
      if (!Number.isFinite(at)) continue;
      const displayActor = visibleActor(entry.actor);
      const actor = entry.actor ? firstName(entry.actor, team) : base.t('adminOrders.activity.someone');
      const described = describeEntry(entry, base, actor);
      if (described.hidden) continue;
      const previous = out[out.length - 1];
      if (described.reorder && previous?.described.reorder && previous.actor === displayActor && previous.entity === entry.entity && previous.at - at <= REORDER_WINDOW_MS) {
        previous.count += 1;
        continue;
      }
      out.push({ id: String(entry.id), at, iso: entry.at, actor: displayActor, entity: String(entry.entity), action: String(entry.action), described, count: 1 });
    }
    return out;
  }, [state.entries, base, team]);

  const visible = React.useMemo(() => (selected.length === 0 ? items : items.filter((i) => i.described.area !== null && selected.includes(i.described.area))), [items, selected]);

  const days = React.useMemo<FeedDay[]>(() => {
    const today = dayKey(now, zone);
    const yesterday = shiftDayKey(today, -1);
    const out: FeedDay[] = [];
    for (const item of visible) {
      const key = dayKey(item.at, zone);
      let day = out[out.length - 1];
      if (!day || day.key !== key) {
        day = { key, label: key === today ? t('adminOrders.activity.today') : key === yesterday ? t('adminOrders.activity.yesterday') : fmt.longDate(item.at), items: [] };
        out.push(day);
      }
      day.items.push(item);
    }
    return out;
  }, [visible, now, zone, fmt, t]);

  // A filter can hide everything loaded so far while older pages hold matches: look further, a few pages at most.
  const tried = React.useRef(0);
  const selectedKey = selected.join(',');
  React.useEffect(() => {
    tried.current = 0;
  }, [selectedKey]);
  React.useEffect(() => {
    if (state.status !== 'ready' || state.more !== 'idle' || !state.hasMore || visible.length > 0 || tried.current >= AUTO_PAGES) return;
    tried.current += 1;
    void loadMore();
  }, [state.status, state.more, state.hasMore, state.entries.length, visible.length, loadMore]);

  const searching = state.status === 'ready' && visible.length === 0 && state.hasMore && tried.current < AUTO_PAGES;
  const loading = state.status === 'loading' || facts === null || searching;

  return (
    <AdminPage description={t('adminOrders.activity.description')}>
      <AreaFilter selected={selected} onToggle={toggle} />

      {state.status === 'error' ? (
        <ActivityError onRetry={reload} />
      ) : loading ? (
        <ActivitySkeleton />
      ) : visible.length === 0 ? (
        <ActivityEmpty filtered={selected.length > 0} onClear={() => setSelected([])} />
      ) : (
        <>
          <ActivityDays days={days} fmt={fmt} now={now} />
          <div className="flex flex-col items-center gap-3">
            {state.more === 'error' ? (
              <p role="alert" className="m-0 flex items-center gap-2 text-m3-body-medium text-error">
                <EntIcon name="error" size={20} />
                {t('adminOrders.activity.moreFailed')}
              </p>
            ) : null}
            {state.hasMore ? (
              <EntButton variant="tonal" icon="keyboard_arrow_down" loading={state.more === 'loading'} onClick={() => void loadMore()} sx={{ minHeight: px44 }} data-testid="activity-load-more">
                {state.more === 'loading' ? t('adminOrders.activity.loadingMore') : t('adminOrders.activity.loadMore')}
              </EntButton>
            ) : null}
          </div>
        </>
      )}
    </AdminPage>
  );
}

export function ActivityAdminPage() {
  return (
    <React.Suspense
      fallback={
        <AdminPage>
          <ActivitySkeleton />
        </AdminPage>
      }
    >
      <ActivityScreen />
    </React.Suspense>
  );
}
