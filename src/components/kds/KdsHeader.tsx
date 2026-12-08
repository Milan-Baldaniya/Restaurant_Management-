'use client';

import * as React from 'react';
import Link from 'next/link';
import { EntChip, EntChipGroup, EntIcon, EntIconButton, EntSearch, EntTabs, useWindowSizeClass } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { RestaurantInfo } from '@/lib/services/types';
import { LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { RestaurantBrand } from '@/components/restaurant/RestaurantBrand';
import { ThemeToggle } from '@/components/restaurant/ThemeToggle';
import type { KdsFilter } from './kds-utils';
import { useNow } from './useNow';

export type KdsView = 'board' | 'history';

/** A screen that has heard nothing from the service for this long calls itself offline. */
const STALE_MS = 20_000;
const px44 = (theme: any) => theme.spacing(11);
const FILTERS: KdsFilter[] = ['all', 'new', 'progress', 'ready'];

function useOnline() {
  const [online, setOnline] = React.useState(true);
  React.useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  return online;
}

/** Live or offline, as an icon and a word. The screen is offline when the browser is, or when the service has gone quiet. */
function ConnectionIndicator({ lastSeen }: { lastSeen: React.MutableRefObject<number> }) {
  const { t } = useLocale();
  const now = useNow();
  const online = useOnline();
  const live = online && now - lastSeen.current < STALE_MS;
  return (
    <span
      role="status"
      data-testid="kds-connection"
      data-state={live ? 'live' : 'offline'}
      className={`inline-flex min-h-9 items-center gap-1 rounded-m3-full px-3 text-m3-label-large ${live ? 'text-on-surface-variant' : 'bg-error-container font-medium text-on-error-container'}`}
    >
      <EntIcon name={live ? 'wifi' : 'wifi_off'} size={20} />
      {live ? t('kds.header.live') : t('kds.header.offline')}
    </span>
  );
}

interface Props {
  restaurant: RestaurantInfo;
  canOpenAdmin: boolean;
  view: KdsView;
  onView: (view: KdsView) => void;
  query: string;
  onQuery: (query: string) => void;
  filter: KdsFilter;
  onFilter: (filter: KdsFilter) => void;
  counts: Record<KdsFilter, number>;
  chime: boolean;
  onChime: (on: boolean) => void;
  lastSeen: React.MutableRefObject<number>;
  onSignOut: () => void;
}

/**
 * The toolbar: who this kitchen is, search, the status filters with counts, Board or History, the bell, the connection,
 * the language and theme, and the way out. On a phone it stacks (and scrolls away with the page, and the language switch moves
 * to the foot of the page); from the medium window size up it is two rows and stays at the top.
 */
export function KdsHeader({ restaurant, canOpenAdmin, view, onView, query, onQuery, filter, onFilter, counts, chime, onChime, lastSeen, onSignOut }: Props) {
  const { t, number } = useLocale();
  const compact = useWindowSizeClass() === 'compact';

  const iconSx = { width: px44, height: px44 };

  const actions = (
    <>
      <ThemeToggle />
      <EntIconButton
        icon={chime ? 'notifications_active' : 'notifications_off'}
        label={t('kds.header.chime')}
        selected={chime}
        onClick={() => onChime(!chime)}
        data-testid="kds-chime"
        sx={iconSx}
      />
      {canOpenAdmin ? (
        <Link
          href="/admin"
          data-testid="kds-admin-link"
          aria-label={t('kds.header.admin')}
          className="md-state-layer inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-m3-full text-on-surface-variant no-underline hover:text-on-surface hover:no-underline m3-medium:px-3"
        >
          <EntIcon name="admin_panel_settings" size={24} />
          <span className="hidden text-m3-label-large m3-medium:inline">{t('kds.header.admin')}</span>
        </Link>
      ) : null}
      <EntIconButton icon="logout" label={t('kds.header.signOut')} onClick={onSignOut} data-testid="sign-out" sx={iconSx} />
    </>
  );

  const search = (
    // From the medium size the search shares a wrapping row with the filter chips: it needs a width of its own, or in Hindi and Gujarati (longer chip labels)
    // a 768 px tablet squeezes it to nothing and the cook cannot search.
    <div className="min-w-0 flex-1 m3-medium:min-w-64 m3-medium:max-w-md" data-testid="kds-search">
      <EntSearch label={t('kds.header.search')} value={query} onChange={(e: any) => onQuery(e.target.value)} onClear={() => onQuery('')} width="100%" />
    </div>
  );

  const tabs = (
    <EntTabs
      variant="secondary"
      value={view}
      onChange={(v: string) => onView(v as KdsView)}
      tabs={[
        { value: 'board', label: t('kds.header.board'), icon: 'view_kanban' },
        { value: 'history', label: t('kds.header.history'), icon: 'history' },
      ]}
      aria-label={t('kds.header.view')}
      data-testid="kds-view-tabs"
      sx={{ minWidth: 0, flex: 1 }}
    />
  );

  const chips =
    view === 'board' ? (
      <EntChipGroup label={t('kds.header.filters')} data-testid="kds-filters">
        {FILTERS.map((f) => (
          <EntChip
            key={f}
            type="filter"
            label={t('kds.filter.withCount', { label: t(`kds.filter.${f}`), count: number(counts[f]) })}
            selected={filter === f}
            onClick={() => onFilter(f)}
            data-testid={`kds-filter-${f}`}
            sx={{ minHeight: px44, height: px44 }}
          />
        ))}
      </EntChipGroup>
    ) : null;

  return (
    <header className="border-b border-outline-variant bg-surface" data-testid="kds-header">
      <div className="mx-auto flex w-full max-w-screen-2xl flex-col gap-3 px-4 py-3 m3-medium:px-6">
        {compact ? (
          <>
            <div className="flex items-center gap-1">
              <div className="min-w-0 flex-1">
                <RestaurantBrand name={restaurant.name} logoUrl={restaurant.logoUrl} />
              </div>
              {actions}
            </div>
            {search}
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">{tabs}</div>
              <ConnectionIndicator lastSeen={lastSeen} />
            </div>
            {chips}
          </>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <RestaurantBrand name={restaurant.name} logoUrl={restaurant.logoUrl} />
              </div>
              <LanguageSwitcher />
              <ConnectionIndicator lastSeen={lastSeen} />
              {actions}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
              {search}
              {chips}
              <div className="ml-auto flex w-72 max-w-full">{tabs}</div>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
