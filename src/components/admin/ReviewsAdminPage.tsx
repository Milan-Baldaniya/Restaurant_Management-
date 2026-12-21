'use client';

import * as React from 'react';
import Link from 'next/link';
import { EntButton, EntIcon, EntSegmentedButtons } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { AdminReview, ReviewDraft } from '@/lib/services/types';
import { FoodLoader } from '@/components/ui/FoodLoader';
import { StarRating } from '@/components/reviews/StarRating';
import { useStaff } from '@/components/staff/StaffProvider';
import { AppSelect } from '@/components/ui/AppSelect';
import { AdminPage } from './AdminPage';
import { ConfirmDialog } from './catalog/ConfirmDialog';
import { px44 } from './catalog/catalog-utils';
import { useCatalogSnackbar } from './catalog/useCatalogSnackbar';
import { useDialogTarget } from './catalog/useDialogTarget';
import { ReviewEditorDialog } from './reviews/ReviewEditorDialog';
import { filterReviews, summarize, type ReviewFilter, type ReviewRange } from './reviews/reviews-model';
import { StatCard } from './venue/StatCard';

const INTL_TAG = { en: 'en-IN', hi: 'hi-IN', gu: 'gu-IN' } as const;

/**
 * What guests rated the restaurant on the menu: four numbers, a filter, and each rating with its table, date and time and whether the guest went on to
 * Google. The owner can add an entry of their own, add a private note to any, and delete any; a guest's own stars and words are never edited.
 */
export function ReviewsAdminPage() {
  const { t, locale, number } = useLocale();
  const { restaurant, services } = useStaff();
  const admin = services?.admin ?? null;

  const [reviews, setReviews] = React.useState<AdminReview[] | null>(null);
  const [loadFailed, setLoadFailed] = React.useState(false);
  // The restaurant's own time zone (so a guest's time reads as the restaurant's clock) and whether the Google link is set.
  const [zone, setZone] = React.useState<string | undefined>(undefined);
  const [hasGoogleLink, setHasGoogleLink] = React.useState(true);
  const [filter, setFilter] = React.useState<ReviewFilter>('all');
  const [range, setRange] = React.useState<ReviewRange>('all');
  const [busy, setBusy] = React.useState(false);
  const [deleteFailed, setDeleteFailed] = React.useState(false);
  const [now, setNow] = React.useState(() => Date.now());
  const editor = useDialogTarget<{ review: AdminReview | null }>();
  const removal = useDialogTarget<AdminReview>();
  const { show, snackbar } = useCatalogSnackbar();

  const load = React.useCallback(async () => {
    if (!admin || !restaurant) return;
    try {
      const [list, settings] = await Promise.all([admin.reviews.list(restaurant), admin.settings.get(restaurant).catch(() => null)]);
      setReviews(list);
      setNow(Date.now());
      if (settings) {
        setZone(settings.timezone);
        setHasGoogleLink(Boolean(settings.googleReviewUrl));
      }
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }, [admin, restaurant]);

  React.useEffect(() => {
    void load();
  }, [load]);

  // New ratings arrive while the owner has the page open: a quiet re-read every 30 seconds, like the dashboard.
  React.useEffect(() => {
    if (!admin || !restaurant) return;
    const timer = setInterval(() => {
      void admin.reviews.list(restaurant).then(
        (list) => {
          setReviews(list);
          setNow(Date.now());
        },
        () => undefined,
      );
    }, 30_000);
    return () => clearInterval(timer);
  }, [admin, restaurant]);

  const stats = React.useMemo(() => summarize(reviews ?? [], now), [reviews, now]);
  const shown = React.useMemo(() => filterReviews(reviews ?? [], filter, range, now), [reviews, filter, range, now]);

  if (!admin || !restaurant) return null;

  const stamp = (iso: string) => {
    const at = new Date(iso);
    const day = new Intl.DateTimeFormat(INTL_TAG[locale], { day: 'numeric', month: 'short', year: 'numeric', timeZone: zone }).format(at);
    return `${day}, ${clock(iso)}`;
  };
  const clock = (iso: string) => new Intl.DateTimeFormat(INTL_TAG[locale], { hour: 'numeric', minute: '2-digit', timeZone: zone }).format(new Date(iso));

  const save = async (draft: ReviewDraft) => {
    const saved = await admin.reviews.save(restaurant, draft);
    setReviews((list) => (list ? (draft.id ? list.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...list]).sort((a, b) => b.reviewedAt.localeCompare(a.reviewedAt)) : [saved]));
    setNow(Date.now());
    editor.hide();
    show(t(draft.id ? 'adminReviews.saved' : 'adminReviews.added'));
  };

  const remove = async () => {
    const review = removal.target;
    if (!review) return;
    setBusy(true);
    setDeleteFailed(false);
    try {
      await admin.reviews.delete(restaurant, review.id);
      setReviews((list) => (list ? list.filter((r) => r.id !== review.id) : list));
      removal.hide();
      show(t('adminReviews.deleted'));
    } catch {
      setDeleteFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const whoOf = (r: AdminReview) => r.guestName || t('adminReviews.row.guest');
  const where = (r: AdminReview) => (r.tableNumber === null ? null : r.tableNumber === 0 ? t('adminReviews.row.parcel') : t('adminReviews.row.table', { number: number(r.tableNumber) }));

  return (
    <AdminPage
      description={t('adminReviews.description')}
      actions={
        <EntButton icon="add" onClick={() => editor.show({ review: null })} sx={{ minHeight: px44 }} data-testid="add-review">
          {t('adminReviews.add')}
        </EntButton>
      }
    >
      {reviews === null && !loadFailed ? <FoodLoader fullScreen={false} text={t('common.loading')} /> : null}

      {loadFailed ? (
        <section className="flex flex-col items-start gap-3 py-4" data-testid="reviews-load-error">
          <h2 className="m-0 text-m3-title-large">{t('adminReviews.loadError')}</h2>
          <EntButton icon="refresh" onClick={() => void load()} sx={{ minHeight: px44 }}>
            {t('common.retry')}
          </EntButton>
        </section>
      ) : null}

      {reviews !== null && !hasGoogleLink ? (
        <section className="flex flex-col items-start gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4" data-testid="reviews-setup">
          <h2 className="m-0 text-m3-title-medium">{t('adminReviews.setup.title')}</h2>
          <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('adminReviews.setup.body')}</p>
          <EntButton component={Link} href="/admin/settings" variant="tonal" icon="settings" sx={{ minHeight: px44 }} data-testid="reviews-setup-action">
            {t('adminReviews.setup.action')}
          </EntButton>
        </section>
      ) : null}

      {reviews !== null ? (
        <>
          <section aria-label={t('adminReviews.stats.label')}>
            <dl className="m-0 grid grid-cols-2 gap-3 m3-medium:gap-4 m3-expanded:grid-cols-4">
              <StatCard id="average" label={t('adminReviews.stats.average')} value={stats.average === null ? t('adminReviews.stats.none') : number(stats.average)} note={t('adminReviews.stats.averageNote')} />
              <StatCard id="total" label={t('adminReviews.stats.total')} value={number(stats.total)} note={t('adminReviews.stats.totalNote')} />
              <StatCard id="opened" label={t('adminReviews.stats.opened')} value={number(stats.opened)} note={t('adminReviews.stats.openedNote', { posted: number(stats.posted) })} />
              <StatCard id="week" label={t('adminReviews.stats.week')} value={number(stats.lastWeek)} note={t('adminReviews.stats.weekNote')} />
            </dl>
          </section>

          {reviews.length > 0 ? (
            <div className="flex flex-wrap items-center gap-3">
              <EntSegmentedButtons
                label={t('adminReviews.filter.label')}
                sx={{ height: px44, '& .MuiToggleButton-root.MuiToggleButton-root': { height: px44 } }}
                value={filter}
                onChange={(v: ReviewFilter) => setFilter(v)}
                segments={[
                  { value: 'all', label: t('adminReviews.filter.all') },
                  { value: 'low', label: t('adminReviews.filter.low') },
                  { value: 'google', label: t('adminReviews.filter.google') },
                ]}
              />
              <div className="min-w-40">
                <AppSelect
                  label={t('adminReviews.filter.range')}
                  value={range}
                  onChange={(v: string) => setRange(v as ReviewRange)}
                  options={[
                    { value: '7', label: t('adminReviews.filter.days7') },
                    { value: '30', label: t('adminReviews.filter.days30') },
                    { value: 'all', label: t('adminReviews.filter.allTime') },
                  ]}
                />
              </div>
            </div>
          ) : null}

          {reviews.length === 0 ? (
            <section className="flex flex-col items-start gap-3 py-4" data-testid="reviews-empty">
              <h2 className="m-0 text-m3-title-large">{t('adminReviews.empty.title')}</h2>
              <p className="m-0 max-w-xl text-m3-body-large text-on-surface-variant">{t('adminReviews.empty.body')}</p>
            </section>
          ) : shown.length === 0 ? (
            <p className="m-0 text-m3-body-large text-on-surface-variant" data-testid="reviews-none">
              {t('adminReviews.empty.filtered')}
            </p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0" data-testid="reviews-list">
              {shown.map((r) => (
                <li
                  key={r.id}
                  data-testid={`review-${r.id}`}
                  data-source={r.source}
                  className="flex flex-col gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 m3-medium:flex-row m3-medium:items-start m3-medium:justify-between"
                >
                  <div className="flex min-w-0 flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <StarRating value={r.rating} label={t('adminReviews.row.stars', { count: r.rating })} size={22} />
                      <h2 className="m-0 min-w-0 break-words text-m3-title-small">{whoOf(r)}</h2>
                      {where(r) ? <span className="text-m3-label-large text-on-surface-variant">{where(r)}</span> : null}
                    </div>
                    <p className="m-0 break-words text-m3-body-large" data-testid="review-comment-text">
                      {r.comment || <span className="text-on-surface-variant">{t('adminReviews.row.noComment')}</span>}
                    </p>
                    {r.ownerNote ? <p className="m-0 break-words text-m3-body-medium text-on-surface-variant">{t('adminReviews.row.note', { note: r.ownerNote })}</p> : null}
                    <p className="m-0 flex flex-wrap items-center gap-x-4 gap-y-1 text-m3-body-small text-on-surface-variant">
                      <span className="inline-flex items-center gap-1" data-testid="review-when">
                        <EntIcon name="schedule" size={16} />
                        {stamp(r.reviewedAt)}
                      </span>
                      {r.googlePostedAt || r.googleOpenedAt ? (
                        <span className={`inline-flex items-center gap-1 ${r.googlePostedAt ? 'text-primary' : ''}`} data-testid="review-google" data-state={r.googlePostedAt ? 'posted' : 'opened'}>
                          <EntIcon name={r.googlePostedAt ? 'check_circle' : 'open_in_new'} size={16} />
                          {r.googlePostedAt
                            ? t('adminReviews.row.postedGoogle', { time: clock(r.googlePostedAt) })
                            : t('adminReviews.row.openedGoogle', { time: clock(r.googleOpenedAt as string) })}
                        </span>
                      ) : null}
                      {r.source === 'manual' ? <span data-testid="review-manual">{t('adminReviews.row.manual')}</span> : null}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <EntButton
                      variant="tonal"
                      icon="edit"
                      aria-label={t('adminReviews.row.editLabel', { name: whoOf(r) })}
                      onClick={() => editor.show({ review: r })}
                      sx={{ minHeight: px44 }}
                      data-testid={`edit-review-${r.id}`}
                    >
                      {t(r.source === 'guest' ? 'adminReviews.row.editNote' : 'adminReviews.row.edit')}
                    </EntButton>
                    <EntButton
                      variant="text"
                      icon="delete"
                      aria-label={t('adminReviews.row.deleteLabel', { name: whoOf(r) })}
                      onClick={() => {
                        setDeleteFailed(false);
                        removal.show(r);
                      }}
                      sx={{ minHeight: px44, color: 'error.main' }}
                      data-testid={`delete-review-${r.id}`}
                    >
                      {t('adminReviews.row.delete')}
                    </EntButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}

      {editor.target && editor.open ? <ReviewEditorDialog key={editor.version} review={editor.target.review} onClose={editor.hide} onSave={save} /> : null}

      {removal.target ? (
        <ConfirmDialog
          open={removal.open}
          title={t('adminReviews.deleteTitle')}
          body={t('adminReviews.deleteBody')}
          busy={busy}
          error={deleteFailed ? t('adminReviews.errors.save') : null}
          onConfirm={() => void remove()}
          onCancel={removal.hide}
        />
      ) : null}

      {snackbar}
    </AdminPage>
  );
}
