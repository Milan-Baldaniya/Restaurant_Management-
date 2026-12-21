'use client';

import * as React from 'react';
import { copyText } from '@/lib/clipboard';
import { readStoredReview, writeStoredReview, type StoredReview } from '@/lib/review-session';
import { isGoogleReviewUrl } from '@/lib/reviews/google-link';
import { getServices, type SubmitReviewResult } from '@/lib/services';
import type { GuestEntry } from '@/lib/guest-session';
import { useTableKnown } from '../GuestBootstrap';

export interface ReviewFormInput {
  rating: number;
  comment: string;
  name: string;
}

/**
 * Everything a screen needs to offer the rating: whether to offer it at all, what this device already sent, the sheet's open state, sending, and the hand-off to Google.
 *
 * It is offered only when the restaurant has reviews on AND the guest came through a table's QR link (`entry.table` known). The database refuses a review for a table
 * that does not exist, so this is only the screen agreeing with it. Opening Google is recorded (never that the guest posted: only Google knows that).
 */
export function useGuestReview(entry: GuestEntry, orderId?: string | null) {
  const { restaurant, table } = entry;
  const { slug } = restaurant;
  const tableKnown = useTableKnown();
  const available = restaurant.features?.reviews === true && tableKnown && Boolean(table);
  const googleUrl = restaurant.googleReviewUrl && isGoogleReviewUrl(restaurant.googleReviewUrl) ? restaurant.googleReviewUrl : null;

  const [stored, setStored] = React.useState<StoredReview | null>(null);
  const [open, setOpen] = React.useState(false);
  const [startRating, setStartRating] = React.useState(0);
  React.useEffect(() => setStored(readStoredReview(slug)), [slug]);

  /** Opens the sheet; a star tapped on the card arrives as `rating`. */
  const start = React.useCallback(
    (rating = 0) => {
      setStartRating(rating || stored?.rating || 0);
      setOpen(true);
    },
    [stored],
  );

  const submit = React.useCallback(
    async (input: ReviewFormInput): Promise<SubmitReviewResult> => {
      const service = getServices(slug).reviews;
      if (!service || !table) return { ok: false, reason: 'unavailable' };
      const result = await service.submit(restaurant, { ...input, table, orderId: orderId ?? null });
      if (result.ok) {
        const next: StoredReview = { id: result.id, rating: input.rating, comment: input.comment.trim(), at: Date.now(), googleOpened: stored?.id === result.id && stored.googleOpened };
        writeStoredReview(slug, next);
        setStored(next);
      }
      return result;
    },
    [slug, restaurant, table, orderId, stored],
  );

  /** Copies the comment (so it can be pasted on Google), opens Google's page in a new tab straight away (inside the tap, or a phone blocks it) and records the tap. Resolves to whether the comment was copied. */
  const openGoogle = React.useCallback(async (): Promise<boolean> => {
    if (!googleUrl || !stored) return false;
    const copying = stored.comment ? copyText(stored.comment) : Promise.resolve(false);
    window.open(googleUrl, '_blank', 'noopener,noreferrer');
    const next = { ...stored, googleOpened: true };
    writeStoredReview(slug, next);
    setStored(next);
    void getServices(slug).reviews?.markOpenedGoogle(restaurant, stored.id);
    return copying;
  }, [googleUrl, stored, slug, restaurant]);

  return { available, stored, googleUrl, open, setOpen, startRating, start, submit, openGoogle };
}

export type GuestReview = ReturnType<typeof useGuestReview>;
