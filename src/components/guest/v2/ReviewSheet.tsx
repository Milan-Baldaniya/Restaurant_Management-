'use client';

import * as React from 'react';
import { EntButton, EntDialog, EntTextField } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { StarRating } from '@/components/reviews/StarRating';
import type { GuestReview } from './useGuestReview';

const px44 = (theme: any) => theme.spacing(11);

const RATING_WORDS = [null, 'guestReview.ratings.one', 'guestReview.ratings.two', 'guestReview.ratings.three', 'guestReview.ratings.four', 'guestReview.ratings.five'] as const;
const FAILURES = {
  invalid: 'guestReview.errors.invalid',
  throttled: 'guestReview.errors.throttled',
  unavailable: 'guestReview.errors.unavailable',
  network: 'guestReview.errors.network',
} as const;

/**
 * The rating sheet: stars, an optional comment and name, Send. After it is sent the same sheet says thank you and offers "Post on Google too" to EVERY guest, whatever
 * the stars (Google's policy forbids sending only the happy ones). The Google button copies the comment so it can be pasted there, and opens Google's own page.
 */
export function ReviewSheet({ review, restaurantName }: { review: GuestReview; restaurantName: string }) {
  return (
    <>
      {review.open ? <ReviewDialog review={review} restaurantName={restaurantName} /> : null}
      {review.asking ? <PostedAsk review={review} /> : null}
      {review.needsScan ? <ScanFirst review={review} restaurantName={restaurantName} /> : null}
    </>
  );
}

/** The star was tapped by someone who has not scanned a table code (a saved link, an old tab): rating is for guests at a table, so it says to scan one. */
function ScanFirst({ review, restaurantName }: { review: GuestReview; restaurantName: string }) {
  const { t } = useLocale();
  return (
    <EntDialog
      open
      icon="qr_code_scanner"
      title={t('guestReview.scan.title')}
      onClose={review.closeScan}
      data-testid="review-scan-first"
      actions={
        <EntButton onClick={review.closeScan} sx={{ minHeight: px44 }} data-testid="review-scan-close">
          {t('guestReview.scan.close')}
        </EntButton>
      }
    >
      <p className="m-0 text-m3-body-large text-on-surface">{t('guestReview.scan.body', { name: restaurantName })}</p>
    </EntDialog>
  );
}

/**
 * Asked when the guest comes back from Google: opening the page proves nothing, so the owner only hears "posted" if the guest says so. Closing it (Escape) counts as
 * "not yet", and the answer is the guest's own word, never Google's.
 */
function PostedAsk({ review }: { review: GuestReview }) {
  const { t } = useLocale();
  return (
    <EntDialog
      open
      title={t('guestReview.ask.title')}
      onClose={() => review.answer(false)}
      data-testid="review-ask"
      actions={
        <>
          <EntButton variant="text" onClick={() => review.answer(false)} sx={{ minHeight: px44 }} data-testid="review-ask-no">
            {t('guestReview.ask.no')}
          </EntButton>
          <EntButton onClick={() => review.answer(true)} sx={{ minHeight: px44 }} data-testid="review-ask-yes">
            {t('guestReview.ask.yes')}
          </EntButton>
        </>
      }
    >
      <p className="m-0 text-m3-body-large text-on-surface">{t('guestReview.ask.body')}</p>
    </EntDialog>
  );
}

function ReviewDialog({ review, restaurantName }: { review: GuestReview; restaurantName: string }) {
  const { t } = useLocale();
  const [step, setStep] = React.useState<'form' | 'done'>('form');
  const [rating, setRating] = React.useState(review.startRating);
  const [comment, setComment] = React.useState(review.stored?.comment ?? '');
  const [name, setName] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const close = () => review.setOpen(false);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (sending) return;
    if (rating < 1) return setError(t(FAILURES.invalid));
    setSending(true);
    setError(null);
    const result = await review.submit({ rating, comment, name });
    setSending(false);
    if (result.ok) setStep('done');
    else setError(t(FAILURES[result.reason]));
  };

  const google = async () => {
    setCopied(await review.openGoogle());
  };

  if (step === 'done') {
    return (
      <EntDialog
        open
        title={t('guestReview.done.title')}
        onClose={close}
        data-testid="review-sheet"
        actions={
          <EntButton variant={review.googleUrl ? 'text' : 'filled'} onClick={close} sx={{ minHeight: px44 }} data-testid="review-done">
            {t('guestReview.done.done')}
          </EntButton>
        }
      >
        <div className="flex flex-col gap-4 text-on-surface" data-testid="review-thanks">
          <p className="m-0 text-m3-body-large">{t('guestReview.done.body', { name: restaurantName })}</p>
          {review.googleUrl ? (
            <div className="flex flex-col gap-2">
              <EntButton icon="open_in_new" onClick={() => void google()} sx={{ minHeight: px44 }} data-testid="review-google">
                {t('guestReview.done.google')}
              </EntButton>
              <p className="m-0 text-m3-body-small text-on-surface-variant">{t('guestReview.done.googleHint')}</p>
              <p className="m-0 min-h-5 text-m3-body-small text-primary" role="status" aria-live="polite" data-testid="review-copied">
                {copied ? t('guestReview.done.copied') : ''}
              </p>
            </div>
          ) : null}
        </div>
      </EntDialog>
    );
  }

  const word = RATING_WORDS[rating];
  return (
    <EntDialog
      open
      title={t('guestReview.sheet.title', { name: restaurantName })}
      onClose={close}
      data-testid="review-sheet"
      actions={
        <>
          <EntButton variant="text" onClick={close} sx={{ minHeight: px44 }} data-testid="review-close">
            {t('guestReview.sheet.close')}
          </EntButton>
          <EntButton type="submit" form="review-sheet-form" loading={sending} sx={{ minHeight: px44 }} data-testid="review-send">
            {t('guestReview.sheet.send')}
          </EntButton>
        </>
      }
    >
      <form id="review-sheet-form" noValidate onSubmit={send} className="flex flex-col gap-4 pt-1 text-on-surface">
        <div className="flex flex-col gap-1">
          <StarRating
            value={rating}
            onChange={(n) => {
              setRating(n);
              setError(null);
            }}
            label={t('guestReview.card.starsGroup')}
            starLabel={(n) => t('guestReview.card.star', { count: n })}
            size={32}
            large
            testId="review-sheet-stars"
          />
          <p className="m-0 min-h-6 text-m3-label-large text-on-surface-variant" aria-live="polite" data-testid="review-word">
            {word ? t(word) : ''}
          </p>
        </div>
        <EntTextField
          label={t('guestReview.sheet.commentLabel')}
          value={comment}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setComment(e.target.value)}
          multiline
          rows={3}
          counterMax={500}
          slotProps={{ htmlInput: { maxLength: 500, 'data-testid': 'review-comment' } }}
        />
        <EntTextField
          label={t('guestReview.sheet.nameLabel')}
          value={name}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
          autoComplete="given-name"
          slotProps={{ htmlInput: { maxLength: 60, 'data-testid': 'review-name' } }}
        />
        {error ? (
          <p role="alert" className="m-0 text-m3-body-medium text-error" data-testid="review-error">
            {error}
          </p>
        ) : null}
      </form>
    </EntDialog>
  );
}
