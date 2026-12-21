'use client';

import * as React from 'react';
import { EntButton, EntIcon, EntTextField } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { AdminReview, ReviewDraft } from '@/lib/services/types';
import { StarRating } from '@/components/reviews/StarRating';
import { CatalogDialog } from '../catalog/CatalogDialog';
import { FormAlert } from '../catalog/FormAlert';
import { fromLocalInput, toLocalInput } from './reviews-model';

const px44 = (theme: any) => theme.spacing(11);

/**
 * Adds a review the owner took by hand (a phone call, a note on paper), or edits one. A review a guest wrote is locked: its stars, words and time are shown
 * as written and only the owner's private note changes (the database holds the same rule). Delete is on the list, not here.
 */
export function ReviewEditorDialog({ review, onClose, onSave }: { review: AdminReview | null; onClose: () => void; onSave: (draft: ReviewDraft) => Promise<void> }) {
  const { t } = useLocale();
  const locked = review?.source === 'guest';
  const [rating, setRating] = React.useState(review?.rating ?? 0);
  const [name, setName] = React.useState(review?.guestName ?? '');
  const [comment, setComment] = React.useState(review?.comment ?? '');
  const [when, setWhen] = React.useState(toLocalInput(review?.reviewedAt ?? new Date().toISOString()));
  const [note, setNote] = React.useState(review?.ownerNote ?? '');
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const title = !review ? t('adminReviews.editor.addTitle') : locked ? t('adminReviews.editor.noteTitle') : t('adminReviews.editor.editTitle');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const reviewedAt = fromLocalInput(when);
    if (!locked) {
      if (rating < 1) return setError(t('adminReviews.errors.rating'));
      if (comment.trim().length > 500 || note.trim().length > 500) return setError(t('adminReviews.errors.long'));
      if (name.trim().length > 60) return setError(t('adminReviews.errors.name'));
      if (!reviewedAt || new Date(reviewedAt).getTime() > Date.now() + 5 * 60_000) return setError(t('adminReviews.errors.date'));
    } else if (note.trim().length > 500) {
      return setError(t('adminReviews.errors.long'));
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({ id: review?.id, rating: locked ? review.rating : rating, comment, guestName: name, reviewedAt: reviewedAt ?? review?.reviewedAt ?? new Date().toISOString(), ownerNote: note });
    } catch {
      setError(t('adminReviews.errors.save'));
      setSaving(false);
    }
  };

  return (
    <CatalogDialog
      open
      title={title}
      onClose={onClose}
      data-testid="review-dialog"
      actions={
        <>
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }}>
            {t('adminReviews.editor.cancel')}
          </EntButton>
          <EntButton type="submit" form="review-form" loading={saving} sx={{ minHeight: px44 }} data-testid="review-save">
            {t('adminReviews.editor.save')}
          </EntButton>
        </>
      }
    >
      <form id="review-form" noValidate onSubmit={submit} className="flex flex-col gap-4 pt-2 text-on-surface">
        {error ? <FormAlert>{error}</FormAlert> : null}

        {locked ? (
          <>
            <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface-variant" data-testid="review-locked">
              <EntIcon name="info" size={20} className="mt-0.5 shrink-0" />
              {t('adminReviews.editor.locked')}
            </p>
            <div className="flex flex-col gap-2 rounded-m3-md border border-outline-variant bg-surface-container-low p-4">
              <StarRating value={review.rating} label={t('adminReviews.row.stars', { count: review.rating })} size={24} />
              <p className="m-0 break-words text-m3-body-large">{review.comment || t('adminReviews.row.noComment')}</p>
              <p className="m-0 text-m3-body-small text-on-surface-variant">{review.guestName || t('adminReviews.row.guest')}</p>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-1">
              <p className="m-0 text-m3-title-small">{t('adminReviews.editor.rating')}</p>
              <StarRating
                value={rating}
                onChange={setRating}
                label={t('adminReviews.editor.rating')}
                starLabel={(n) => t('adminReviews.row.stars', { count: n })}
                testId="review-rating"
              />
            </div>
            <EntTextField
              label={t('adminReviews.editor.name')}
              value={name}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 60, autoComplete: 'off', 'data-testid': 'review-name' } }}
            />
            <EntTextField
              label={t('adminReviews.editor.comment')}
              value={comment}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setComment(e.target.value)}
              multiline
              rows={3}
              counterMax={500}
              slotProps={{ htmlInput: { maxLength: 500, 'data-testid': 'review-comment' } }}
            />
            <EntTextField
              type="datetime-local"
              label={t('adminReviews.editor.date')}
              value={when}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setWhen(e.target.value)}
              slotProps={{ htmlInput: { max: toLocalInput(new Date().toISOString()), 'data-testid': 'review-date' }, inputLabel: { shrink: true } }}
            />
          </>
        )}

        <EntTextField
          label={t('adminReviews.editor.note')}
          supportingText={t('adminReviews.editor.noteHint')}
          value={note}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNote(e.target.value)}
          multiline
          rows={2}
          counterMax={500}
          slotProps={{ htmlInput: { maxLength: 500, 'data-testid': 'review-note' } }}
        />
      </form>
    </CatalogDialog>
  );
}
