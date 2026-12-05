'use client';

import * as React from 'react';
import { EntButton, EntSearch } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { platform } from '@/lib/platform/service';
import type { LeadFilterStatus, LeadRow, LeadStatus } from '@/lib/platform/types';
import { AdminPage } from '@/components/admin/AdminPage';
import { PageState } from '@/components/admin/venue/PageState';
import { StatCard } from '@/components/admin/venue/StatCard';
import { AppSelect } from '@/components/ui/AppSelect';
import { usePlatform } from '../PlatformProvider';
import { BTN, EmptyState, ErrorNote, px44 } from '../ui';
import { LeadCard } from './LeadCard';
import { LeadNotesDialog } from './LeadNotesDialog';
import { leadErrorText } from './leadText';
import { useLeadList } from './useLeadList';

const SEARCH_DELAY_MS = 300;
/** The page's main job is the work still to do: leads nobody has called yet and leads still being talked to. */
const DEFAULT_STATUS: LeadFilterStatus = 'open';
const FILTERS: readonly LeadFilterStatus[] = ['open', 'new', 'contacted', 'converted', 'spam', 'archived', 'all'];

/**
 * The call-back requests that came in from the public website. Company staff go through the open ones, newest first: call or message the
 * person from the card, then move the lead to contacted, converted, spam or archived (the control saves at once) and keep a note of what was said.
 */
export function PlatformLeadsPage() {
  const { t, number } = useLocale();
  const { notify } = usePlatform();

  const [search, setSearch] = React.useState('');
  const [q, setQ] = React.useState('');
  const [status, setStatus] = React.useState<LeadFilterStatus>(DEFAULT_STATUS);

  // A search typed here is applied after a short pause, once per burst of typing.
  React.useEffect(() => {
    if (search.trim() === q) return;
    const timer = setTimeout(() => setQ(search.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, q]);

  const list = useLeadList(q, status);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [problem, setProblem] = React.useState<{ id: string; message: string } | null>(null);
  const [editing, setEditing] = React.useState<LeadRow | null>(null);
  const resultsRef = React.useRef<HTMLElement>(null);
  const focusAfter = React.useRef<string | null>(null);

  // A card's control is disabled while its change is saved, which takes the keyboard with it; once it works again the focus goes back to it (or to
  // the list, when the lead has left it).
  React.useEffect(() => {
    const id = focusAfter.current;
    if (busyId !== null || !id) return;
    focusAfter.current = null;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    (document.getElementById(`lead-status-${id}`) ?? resultsRef.current)?.focus({ preventScroll: true });
  }, [busyId]);

  const change = async (lead: LeadRow, next: LeadStatus) => {
    if (busyId) return;
    setBusyId(lead.id);
    setProblem(null);
    try {
      await platform.setLeadStatus(lead.id, next);
      notify(t('platform.leads.statusSaved', { status: t(`platform.leads.status.${next}`) }));
    } catch (error) {
      setProblem({ id: lead.id, message: leadErrorText(t, error) });
    }
    // The list is brought up to date after a failure too (the lead may be gone), and the card stays busy until it is, so its control never
    // shows the old status for a moment after the new one was saved.
    await list.reload();
    focusAfter.current = lead.id;
    setBusyId(null);
  };

  if (!list.data) {
    return (
      <AdminPage>
        <div data-testid={list.error ? 'leads-load-error' : undefined}>
          <PageState failed={list.error !== null} onRetry={() => void list.reload()} />
        </div>
      </AdminPage>
    );
  }

  const { total, stats } = list.data;
  const rows = list.data.rows;
  const anyFilter = Boolean(q) || status !== DEFAULT_STATUS;
  // Nothing open, and nothing asked for: every lead has been dealt with (as against a search or a status that finds nothing).
  const allDealtWith = !q && status === DEFAULT_STATUS;
  const clear = () => {
    setSearch('');
    setQ('');
    setStatus(DEFAULT_STATUS);
  };

  const statusOptions = FILTERS.map((value) => ({
    value,
    label: value === 'open' ? t('platform.leads.filterOpen') : value === 'all' ? t('platform.leads.filterAll') : t(`platform.leads.status.${value}`),
    description: value === 'open' ? t('platform.leads.filterOpenHint') : undefined,
  }));

  return (
    <AdminPage description={t('platform.leads.pageDescription')}>
      <section aria-label={t('platform.leads.statsLabel')}>
        <dl className="m-0 grid grid-cols-2 gap-3 m3-medium:grid-cols-4 m3-medium:gap-4">
          <StatCard
            id="lead-stat-new"
            label={t('platform.leads.status.new')}
            value={number(stats.new)}
            note={stats.new > 0 ? t('platform.leads.statNewNote') : t('platform.leads.statNewNone')}
          />
          <StatCard id="lead-stat-contacted" label={t('platform.leads.status.contacted')} value={number(stats.contacted)} note={t('platform.leads.statContactedNote')} />
          <StatCard id="lead-stat-converted" label={t('platform.leads.status.converted')} value={number(stats.converted)} note={t('platform.leads.statConvertedNote')} />
          <StatCard id="lead-stat-all" label={t('platform.leads.statAll')} value={number(stats.total)} note={t('platform.leads.statAllNote', { count: number(stats.open) })} />
        </dl>
      </section>

      {/* From 600px the search and status stay at the top of the scrolling area, so they are within reach of a long list; a phone keeps its screen for the list. */}
      <div
        role="group"
        aria-label={t('platform.leads.filters')}
        className="-mx-4 flex flex-col gap-3 bg-surface-container-lowest px-4 py-2 m3-medium:sticky m3-medium:top-0 m3-medium:z-sticky m3-medium:-mx-6 m3-medium:flex-row m3-medium:items-start m3-medium:px-6"
        data-testid="leads-toolbar"
      >
        <div className="min-w-0 flex-1 m3-medium:max-w-md">
          <EntSearch
            label={t('platform.leads.searchLabel')}
            placeholder={t('platform.leads.searchPlaceholder')}
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
            width="100%"
            data-testid="leads-search"
          />
        </div>
        <div className="min-w-0 m3-medium:w-56">
          <AppSelect label={t('platform.leads.statusLabel')} value={status} onChange={(value) => setStatus(value as LeadFilterStatus)} options={statusOptions} data-testid="leads-filter-status" />
        </div>
      </div>

      <section ref={resultsRef} tabIndex={-1} aria-label={t('platform.leads.listLabel')} aria-busy={list.loading} className="flex flex-col gap-4 outline-none" data-testid="leads-results">
        {list.error ? (
          <div className="flex flex-col items-start gap-2">
            <ErrorNote data-testid="leads-load-error">{leadErrorText(t, list.error)}</ErrorNote>
            <EntButton variant="tonal" icon="refresh" onClick={() => void list.reload()} sx={BTN}>
              {t('common.retry')}
            </EntButton>
          </div>
        ) : null}

        <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
          <p role="status" className="m-0 text-m3-body-medium text-on-surface-variant" data-testid="leads-count">
            {total === 0 ? t('platform.leads.countNone') : t('platform.leads.count', { shown: number(rows.length), total: number(total) })}
          </p>
          {anyFilter ? (
            <EntButton variant="text" icon="filter_alt_off" onClick={clear} sx={{ minHeight: px44 }} data-testid="leads-clear">
              {t('platform.leads.clear')}
            </EntButton>
          ) : null}
        </div>

        {rows.length === 0 ? (
          stats.total === 0 ? (
            <EmptyState icon="support_agent" title={t('platform.leads.emptyTitle')} body={t('platform.leads.emptyBody')} data-testid="leads-empty" />
          ) : allDealtWith ? (
            <EmptyState
              icon="task_alt"
              title={t('platform.leads.doneTitle')}
              body={t('platform.leads.doneBody')}
              action={
                <EntButton variant="tonal" icon="list" onClick={() => setStatus('all')} sx={BTN} data-testid="leads-show-all">
                  {t('platform.leads.showAll')}
                </EntButton>
              }
              data-testid="leads-no-match"
            />
          ) : (
            <EmptyState
              icon="search_off"
              title={t('platform.leads.noMatchTitle')}
              body={t('platform.leads.noMatchBody')}
              action={
                <EntButton variant="tonal" icon="filter_alt_off" onClick={clear} sx={BTN}>
                  {t('platform.leads.clear')}
                </EntButton>
              }
              data-testid="leads-no-match"
            />
          )
        ) : (
          <ul className={`m-0 flex list-none flex-col gap-3 p-0 ${list.loading ? 'opacity-60' : ''}`} data-testid="leads-list">
            {rows.map((lead) => (
              <LeadCard
                key={lead.id}
                lead={lead}
                busy={busyId === lead.id}
                locked={busyId !== null}
                error={problem?.id === lead.id ? problem.message : null}
                onStatus={(row, next) => void change(row, next)}
                onEditNotes={(row) => {
                  setProblem(null);
                  setEditing(row);
                }}
              />
            ))}
          </ul>
        )}

        {list.moreError ? <ErrorNote data-testid="leads-more-error">{leadErrorText(t, list.moreError)}</ErrorNote> : null}
        {rows.length < total ? (
          <div className="flex justify-center">
            <EntButton variant="outlined" icon="keyboard_arrow_down" loading={list.moreBusy} disabled={list.loading} onClick={() => void list.more()} sx={BTN} data-testid="leads-more">
              {t('platform.leads.loadMore')}
            </EntButton>
          </div>
        ) : null}
      </section>

      <LeadNotesDialog
        lead={editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          notify(t('platform.leads.notesSaved'));
          void list.reload();
        }}
      />
    </AdminPage>
  );
}
