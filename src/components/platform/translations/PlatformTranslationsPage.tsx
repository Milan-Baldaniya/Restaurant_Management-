'use client';

import * as React from 'react';
import { EntButton, EntIcon, EntSearch } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { translationErrorText } from '@/lib/platform/errors';
import { platform } from '@/lib/platform/service';
import type { TranslationEntry, TranslationPage, TranslationReview } from '@/lib/platform/types';
import { AdminPage } from '@/components/admin/AdminPage';
import { PageState } from '@/components/admin/venue/PageState';
import { StatCard } from '@/components/admin/venue/StatCard';
import { AppSelect } from '@/components/ui/AppSelect';
import { usePlatform } from '../PlatformProvider';
import { BTN, EmptyState, ErrorNote, px44, useRelativeDate } from '../ui';
import { AddTranslationDialog, DeleteTranslationDialog, EditTranslationDialog, useSavedMessage } from './TranslationDialogs';
import { useLanguageNames } from './useLanguageNames';

const PAGE_SIZE = 50;
/** The most the database returns in one answer; a refresh after a change asks for as many rows as are on screen, up to this. */
const MAX_REFRESH = 200;
const SEARCH_DELAY_MS = 300;
/** The page's main job is to work through what a native speaker has not yet confirmed. */
const DEFAULT_REVIEW: TranslationReview = 'unchecked';
/** The languages the starter entries are in; others join the language filter as they turn up in the list. */
const STARTER_LANGUAGES = ['hi', 'gu', 'mr'];
const REVIEWS: readonly TranslationReview[] = ['unchecked', 'checked', 'all'];

const entryId = (entry: TranslationEntry) => `${entry.sourceLocale}|${entry.targetLocale}|${entry.key}`;

/**
 * The list the page shows: the first page for the current search and filters, more of it on request, and a refresh that keeps as many rows on
 * screen as there already were (so confirming or deleting one entry does not send the person back to the top of a long list). An answer that
 * arrives after a newer question was asked is ignored.
 */
function useTranslationList(q: string, review: TranslationReview, target: string) {
  const [data, setData] = React.useState<TranslationPage | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [loading, setLoading] = React.useState(true);
  const [moreBusy, setMoreBusy] = React.useState(false);
  const [moreError, setMoreError] = React.useState<unknown>(null);
  const latest = React.useRef(0);
  const shown = React.useRef(0);
  shown.current = data?.rows.length ?? 0;

  const load = React.useCallback(
    async (keep: number) => {
      const ticket = ++latest.current;
      setLoading(true);
      try {
        const page = await platform.translations({ q, review, target, limit: Math.min(MAX_REFRESH, Math.max(PAGE_SIZE, keep)), offset: 0 });
        if (ticket !== latest.current) return;
        setData(page);
        setError(null);
        setMoreError(null);
      } catch (failure) {
        if (ticket === latest.current) setError(failure);
      } finally {
        if (ticket === latest.current) setLoading(false);
      }
    },
    [q, review, target],
  );

  // A new search or filter asks for the first page again.
  React.useEffect(() => {
    void load(0);
  }, [load]);

  const reload = React.useCallback(() => load(shown.current), [load]);

  const more = React.useCallback(async () => {
    const ticket = latest.current;
    setMoreBusy(true);
    setMoreError(null);
    try {
      const page = await platform.translations({ q, review, target, limit: PAGE_SIZE, offset: shown.current });
      if (ticket !== latest.current) return;
      setData((prev) => {
        if (!prev) return page;
        const have = new Set(prev.rows.map(entryId));
        return { ...page, rows: [...prev.rows, ...page.rows.filter((row) => !have.has(entryId(row)))] };
      });
    } catch (failure) {
      if (ticket === latest.current) setMoreError(failure);
    } finally {
      setMoreBusy(false);
    }
  }, [q, review, target]);

  return { data, error, loading, moreBusy, moreError, reload, more };
}

/** A small label with an icon and a word: colour only reinforces them. */
function Badge({ tone, icon, children, ...rest }: { tone: string; icon: string; children: React.ReactNode; 'data-testid'?: string; 'data-value'?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-m3-sm px-2 py-1 text-m3-label-medium ${tone}`} {...rest}>
      <EntIcon name={icon} size={18} />
      {children}
    </span>
  );
}

function EntryRow({
  entry,
  index,
  busy,
  onEdit,
  onVerify,
  onDelete,
}: {
  entry: TranslationEntry;
  index: number;
  busy: boolean;
  onEdit: (entry: TranslationEntry) => void;
  onVerify: (entry: TranslationEntry) => void;
  onDelete: (entry: TranslationEntry) => void;
}) {
  const { t, number } = useLocale();
  const languages = useLanguageNames();
  const relative = useRelativeDate();
  const source = languages.name(entry.sourceLocale);
  const language = languages.name(entry.targetLocale);
  const vars = { language, source: entry.sourceText };
  const usesText = entry.uses <= 0 ? t('platform.translations.usesNone') : entry.uses === 1 ? t('platform.translations.usesOne') : t('platform.translations.usesMany', { count: number(entry.uses) });

  return (
    <li
      data-testid="tm-entry"
      data-index={index}
      data-key={entry.key}
      data-target={entry.targetLocale}
      data-verified={entry.verified}
      aria-busy={busy}
      className="flex flex-col gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 m3-medium:p-5"
    >
      <dl className="m-0 grid grid-cols-1 gap-3 m3-medium:grid-cols-2 m3-medium:gap-6">
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-m3-label-medium text-on-surface-variant">{source}</dt>
          <dd lang={entry.sourceLocale} className="m-0 break-words text-m3-body-large text-on-surface" data-testid="tm-source">
            {entry.sourceText}
          </dd>
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-m3-label-medium text-on-surface-variant">{language}</dt>
          <dd lang={entry.targetLocale} className="m-0 break-words text-m3-title-medium text-on-surface" data-testid="tm-text">
            {entry.text}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Badge
          tone={entry.origin === 'staff' ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container-highest text-on-surface'}
          icon={entry.origin === 'staff' ? 'badge' : 'api'}
          data-testid="tm-origin"
          data-value={entry.origin}
        >
          <span className="sr-only">{t('platform.translations.originLabel')}: </span>
          {t(`platform.translations.origin.${entry.origin}`)}
        </Badge>
        <Badge
          tone={entry.verified ? 'bg-primary-container text-on-primary-container' : 'bg-tertiary-container text-on-tertiary-container'}
          icon={entry.verified ? 'check_circle' : 'pending'}
          data-testid="tm-review"
          data-value={entry.verified ? 'checked' : 'unchecked'}
        >
          {entry.verified ? t('platform.translations.review.checked') : t('platform.translations.review.unchecked')}
        </Badge>
        <span className="inline-flex items-center gap-1 text-m3-body-small text-on-surface-variant" data-testid="tm-uses">
          <EntIcon name="repeat" size={18} />
          {usesText}
        </span>
        <span className="text-m3-body-small text-on-surface-variant">{t('platform.translations.updated', { when: relative(entry.updatedAt) })}</span>
      </div>

      <div className="-mx-2 flex flex-wrap items-center gap-1">
        <EntButton variant="text" icon="edit" onClick={() => onEdit(entry)} disabled={busy} aria-label={t('platform.translations.editFor', vars)} sx={BTN} data-testid="tm-edit">
          {t('platform.translations.edit')}
        </EntButton>
        {entry.verified ? null : (
          <EntButton variant="tonal" icon="task_alt" loading={busy} onClick={() => onVerify(entry)} aria-label={t('platform.translations.verifyFor', vars)} sx={BTN} data-testid="tm-verify">
            {t('platform.translations.verify')}
          </EntButton>
        )}
        <EntButton variant="text" icon="delete" onClick={() => onDelete(entry)} disabled={busy} aria-label={t('platform.translations.removeFor', vars)} sx={BTN} data-testid="tm-delete">
          {t('platform.translations.remove')}
        </EntButton>
      </div>
    </li>
  );
}

/**
 * The shared translation memory: the short menu texts that were translated once (by an engine, or written by a company person) and are reused
 * for every restaurant. A native speaker goes through what is not yet confirmed, most reused first, and confirms or corrects each one; a
 * correction reaches every menu that was made from the old wording.
 */
export function PlatformTranslationsPage() {
  const { t, number } = useLocale();
  const { notify } = usePlatform();
  const languages = useLanguageNames();
  const savedMessage = useSavedMessage();

  const [search, setSearch] = React.useState('');
  const [q, setQ] = React.useState('');
  const [review, setReview] = React.useState<TranslationReview>(DEFAULT_REVIEW);
  const [target, setTarget] = React.useState('');
  const [seen, setSeen] = React.useState<string[]>(STARTER_LANGUAGES);

  // A search typed here is applied after a short pause, once per burst of typing.
  React.useEffect(() => {
    if (search.trim() === q) return;
    const timer = setTimeout(() => setQ(search.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, q]);

  const list = useTranslationList(q, review, target);
  const [problem, setProblem] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [adding, setAdding] = React.useState(false);
  const [editing, setEditing] = React.useState<TranslationEntry | null>(null);
  const [deleting, setDeleting] = React.useState<TranslationEntry | null>(null);
  const resultsRef = React.useRef<HTMLElement>(null);

  // The language filter offers the languages the entries are in: the starters, plus any other the list has shown so far.
  const rows = list.data?.rows;
  React.useEffect(() => {
    if (!rows) return;
    setSeen((prev) => {
      const next = new Set(prev);
      for (const row of rows) next.add(row.targetLocale);
      return next.size === prev.length ? prev : Array.from(next);
    });
  }, [rows]);
  const languageOptions = React.useMemo(
    () => [{ value: '', label: t('platform.translations.allLanguages') }, ...languages.options(Array.from(new Set([...seen, ...(target ? [target] : [])])))],
    [languages, seen, target, t],
  );

  /** Reloads after a change. A row that has just left the list (confirmed, so no longer "needs checking") takes the focus with it; put it on the list. */
  const refresh = async () => {
    await list.reload();
    window.setTimeout(() => {
      const active = document.activeElement;
      if (!active || active === document.body) resultsRef.current?.focus();
    }, 400);
  };

  const verify = async (entry: TranslationEntry) => {
    if (busyId) return;
    setBusyId(entryId(entry));
    setProblem(null);
    try {
      await platform.verifyTranslation(entry);
      notify(t('platform.translations.verified'));
    } catch (error) {
      setProblem(translationErrorText(t, error, languages.name(entry.targetLocale)));
    } finally {
      setBusyId(null);
    }
    await refresh();
  };

  if (!list.data) {
    return (
      <AdminPage>
        <PageState failed={list.error !== null} onRetry={() => void list.reload()} />
      </AdminPage>
    );
  }

  const { total, stats } = list.data;
  const shownRows = list.data.rows;
  const narrowed = Boolean(q || target);
  const anyFilter = narrowed || review !== DEFAULT_REVIEW;
  const clear = () => {
    setSearch('');
    setQ('');
    setReview(DEFAULT_REVIEW);
    setTarget('');
  };

  const addButton = (
    <EntButton icon="add" onClick={() => setAdding(true)} sx={BTN} data-testid="tm-add">
      {t('platform.translations.add')}
    </EntButton>
  );

  return (
    <AdminPage description={t('platform.translations.pageDescription')} actions={addButton}>
      <section aria-label={t('platform.translations.statsLabel')} className="flex flex-col gap-3">
        <dl className="m-0 grid grid-cols-2 gap-3 m3-medium:grid-cols-4 m3-medium:gap-4">
          <StatCard id="tm-entries" label={t('platform.translations.entries')} value={number(stats.entries)} note={t('platform.translations.entriesNote', { count: number(stats.checked) })} />
          <StatCard
            id="tm-unchecked"
            label={t('platform.translations.unchecked')}
            value={number(stats.unchecked)}
            note={stats.unchecked > 0 ? t('platform.translations.uncheckedNote') : t('platform.translations.uncheckedNone')}
          />
          <StatCard id="tm-uses" label={t('platform.translations.uses')} value={number(stats.uses)} note={t('platform.translations.usesNote')} />
          <StatCard id="tm-chars" label={t('platform.translations.chars')} value={number(stats.charsSaved)} note={t('platform.translations.charsNote')} />
        </dl>
        <p className="m-0 max-w-3xl text-m3-body-medium text-on-surface-variant" data-testid="tm-savings">
          {t('platform.translations.savings')}
        </p>
      </section>

      {/* From 600px the search and filters stay at the top of the scrolling area, so they are within reach of a long list; a phone keeps its screen for the list. */}
      <div
        role="group"
        aria-label={t('platform.translations.filters')}
        className="-mx-4 flex flex-col gap-3 bg-surface-container-lowest px-4 py-2 m3-medium:sticky m3-medium:top-0 m3-medium:z-sticky m3-medium:-mx-6 m3-medium:flex-row m3-medium:items-start m3-medium:px-6"
        data-testid="tm-toolbar"
      >
        <div className="min-w-0 flex-1 m3-medium:max-w-md">
          <EntSearch
            label={t('platform.translations.searchLabel')}
            placeholder={t('platform.translations.searchPlaceholder')}
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
            width="100%"
            data-testid="tm-search"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 m3-medium:flex m3-medium:gap-3">
          <div className="min-w-0 m3-medium:w-52">
            <AppSelect
              label={t('platform.translations.filterReview')}
              value={review}
              onChange={(value) => setReview(value as TranslationReview)}
              options={REVIEWS.map((r) => ({ value: r, label: t(`platform.translations.review${r === 'all' ? 'All' : r === 'checked' ? 'Checked' : 'Unchecked'}`) }))}
              data-testid="tm-filter-review"
            />
          </div>
          <div className="min-w-0 m3-medium:w-56">
            <AppSelect label={t('platform.translations.filterLanguage')} value={target} onChange={setTarget} options={languageOptions} data-testid="tm-filter-language" />
          </div>
        </div>
      </div>

      <section ref={resultsRef} tabIndex={-1} aria-label={t('platform.translations.listLabel')} aria-busy={list.loading} className="flex flex-col gap-4 outline-none" data-testid="tm-results">
        {problem ? <ErrorNote data-testid="tm-error">{problem}</ErrorNote> : null}
        {list.error ? (
          <div className="flex flex-col items-start gap-2">
            <ErrorNote data-testid="tm-load-error">{translationErrorText(t, list.error)}</ErrorNote>
            <EntButton variant="tonal" icon="refresh" onClick={() => void list.reload()} sx={BTN}>
              {t('common.retry')}
            </EntButton>
          </div>
        ) : null}

        <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
          <p role="status" className="m-0 text-m3-body-medium text-on-surface-variant" data-testid="tm-count">
            {total === 0 ? t('platform.translations.countNone') : t('platform.translations.count', { shown: number(shownRows.length), total: number(total) })}
          </p>
          {anyFilter ? (
            <EntButton variant="text" icon="filter_alt_off" onClick={clear} sx={{ minHeight: px44 }} data-testid="tm-clear">
              {t('platform.translations.clear')}
            </EntButton>
          ) : null}
        </div>

        {shownRows.length === 0 ? (
          stats.entries === 0 ? (
            <EmptyState
              icon="translate"
              title={t('platform.translations.emptyTitle')}
              body={t('platform.translations.emptyBody')}
              action={
                <EntButton variant="tonal" icon="add" onClick={() => setAdding(true)} sx={BTN}>
                  {t('platform.translations.add')}
                </EntButton>
              }
              data-testid="tm-empty"
            />
          ) : review === 'unchecked' && !narrowed ? (
            <EmptyState
              icon="task_alt"
              title={t('platform.translations.allCheckedTitle')}
              body={t('platform.translations.allCheckedBody')}
              action={
                <EntButton variant="tonal" icon="list" onClick={() => setReview('all')} sx={BTN} data-testid="tm-show-all">
                  {t('platform.translations.showAll')}
                </EntButton>
              }
              data-testid="tm-all-checked"
            />
          ) : (
            <EmptyState
              icon="search_off"
              title={t('platform.translations.noMatchTitle')}
              body={t('platform.translations.noMatchBody')}
              action={
                <EntButton variant="tonal" icon="filter_alt_off" onClick={clear} sx={BTN}>
                  {t('platform.translations.clear')}
                </EntButton>
              }
              data-testid="tm-no-match"
            />
          )
        ) : (
          <ul className={`m-0 flex list-none flex-col gap-3 p-0 ${list.loading ? 'opacity-60' : ''}`} data-testid="tm-list">
            {shownRows.map((entry, index) => (
              <EntryRow
                key={entryId(entry)}
                entry={entry}
                index={index}
                busy={busyId === entryId(entry)}
                onEdit={(row) => {
                  setProblem(null);
                  setEditing(row);
                }}
                onVerify={(row) => void verify(row)}
                onDelete={(row) => {
                  setProblem(null);
                  setDeleting(row);
                }}
              />
            ))}
          </ul>
        )}

        {list.moreError ? <ErrorNote data-testid="tm-more-error">{translationErrorText(t, list.moreError)}</ErrorNote> : null}
        {shownRows.length < total ? (
          <div className="flex justify-center">
            <EntButton variant="outlined" icon="keyboard_arrow_down" loading={list.moreBusy} disabled={list.loading} onClick={() => void list.more()} sx={BTN} data-testid="tm-more">
              {t('platform.translations.loadMore')}
            </EntButton>
          </div>
        ) : null}
      </section>

      <AddTranslationDialog
        open={adding}
        onClose={() => setAdding(false)}
        onSaved={(refreshed) => {
          setAdding(false);
          setProblem(null);
          notify(savedMessage('added', refreshed));
          void refresh();
        }}
      />
      <EditTranslationDialog
        entry={editing}
        onClose={() => setEditing(null)}
        onSaved={(refreshed) => {
          setEditing(null);
          setProblem(null);
          notify(savedMessage('saved', refreshed));
          void refresh();
        }}
      />
      <DeleteTranslationDialog
        entry={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={() => {
          setDeleting(null);
          setProblem(null);
          notify(t('platform.translations.deleted'));
          void refresh();
        }}
      />
    </AdminPage>
  );
}
