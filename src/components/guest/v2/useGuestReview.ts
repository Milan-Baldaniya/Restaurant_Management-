'use client';

import * as React from 'react';
import { copyText } from '@/lib/clipboard';
import { readRememberedTable, readStoredReview, writeRememberedTable, writeStoredReview, type StoredReview } from '@/lib/review-session';
import { isGoogleReviewUrl } from '@/lib/reviews/google-link';
import { getServices, type SubmitReviewResult } from '@/lib/services';
import type { GuestEntry } from '@/lib/guest-session';
import type { TableRef } from '@/lib/services/types';
import { useTableKnown } from '../GuestBootstrap';

export interface ReviewFormInput {
  rating: number;
  comment: string;
  name: string;
}

/**
 * Everything a screen needs to offer the rating: whether to offer it at all, what this device already sent, the sheet's open state, sending, and the hand-off to Google.
 *
 * The star is shown whenever the restaurant has reviews on (so it never just disappears). Rating itself needs a table the guest scanned: the one in this visit, or the last one
 * this device scanned here in the past 12 hours (a new tab or a saved link opens without a table). With none, the star says "scan the QR code on your table first"
 * (`canRate` false, `needsScan`). The database refuses a review for a table that does not exist, so this is only the screen agreeing with it.
 *
 * Opening Google's page proves nothing about a review being posted, so when the guest comes back (the tab visible again, or the page loaded fresh) it asks "Did you post
 * it?" once, and records the answer as the guest's own word (`asking`, `answer`). Only that answer, never the tap alone, says "posted" to the owner.
 */
export function useGuestReview(entry: GuestEntry, orderId?: string | null) {
  const { restaurant, table } = entry;
  const { slug } = restaurant;
  const tableKnown = useTableKnown();
  const available = restaurant.features?.reviews === true && tableKnown;
  // The table of this visit, else the one this device scanned here lately.
  const [remembered, setRemembered] = React.useState<TableRef | null>(null);
  React.useEffect(() => {
    if (!tableKnown) return;
    if (table) writeRememberedTable(slug, table);
    setRemembered(table ?? readRememberedTable(slug));
  }, [slug, tableKnown, table]);
  const rateTable: TableRef | null = table ?? remembered;
  const canRate = available && Boolean(rateTable);
  const [needsScan, setNeedsScan] = React.useState(false);
  const googleUrl = restaurant.googleReviewUrl && isGoogleReviewUrl(restaurant.googleReviewUrl) ? restaurant.googleReviewUrl : null;

  const [stored, setStored] = React.useState<StoredReview | null>(null);
  const [open, setOpen] = React.useState(false);
  const [startRating, setStartRating] = React.useState(0);
  const [asking, setAsking] = React.useState(false);
  /** This page opened Google (so the question waits until the guest has really been away), as opposed to a page loaded fresh with the answer still owed. */
  const openedHere = React.useRef(false);
  React.useEffect(() => setStored(readStoredReview(slug)), [slug]);

  const remember = React.useCallback(
    (next: StoredReview) => {
      writeStoredReview(slug, next);
      setStored(next);
    },
    [slug],
  );

  // The question, once per visit to Google.
  const owed = Boolean(stored?.googleOpened) && stored?.googleAnswered === false;
  React.useEffect(() => {
    if (!owed) return;
    if (!openedHere.current) {
      if (document.visibilityState === 'visible') setAsking(true);
      return;
    }
    let away = false;
    const onChange = () => {
      if (document.visibilityState === 'hidden') away = true;
      else if (away) {
        away = false;
        setAsking(true);
      }
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, [owed]);

  /** Opens the sheet; a star tapped on the card arrives as `rating`. */
  const start = React.useCallback(
    (rating = 0) => {
      if (!canRate) return setNeedsScan(true);
      setStartRating(rating || stored?.rating || 0);
      setOpen(true);
    },
    [stored, canRate],
  );

  const submit = React.useCallback(
    async (input: ReviewFormInput): Promise<SubmitReviewResult> => {
      const service = getServices(slug).reviews;
      if (!service || !rateTable) return { ok: false, reason: 'unavailable' };
      const result = await service.submit(restaurant, { ...input, table: rateTable, orderId: orderId ?? null });
      if (result.ok) {
        // An edit within 30 minutes is the same review: what it already knows about Google stays.
        const same = stored?.id === result.id ? stored : null;
        remember({
          id: result.id, rating: input.rating, comment: input.comment.trim(), at: Date.now(),
          googleOpened: same?.googleOpened ?? false, googlePosted: same?.googlePosted ?? false, googleAnswered: same?.googleAnswered ?? true,
        });
      }
      return result;
    },
    [slug, restaurant, rateTable, orderId, stored, remember],
  );

  /** Copies the comment (so it can be pasted on Google), opens Google's page in a new tab straight away (inside the tap, or a phone blocks it) and records the tap. Resolves to whether the comment was copied. */
  const openGoogle = React.useCallback(async (): Promise<boolean> => {
    if (!googleUrl || !stored) return false;
    const copying = stored.comment ? copyText(stored.comment) : Promise.resolve(false);
    window.open(googleUrl, '_blank', 'noopener,noreferrer');
    openedHere.current = true;
    remember({ ...stored, googleOpened: true, googleAnswered: false });
    void getServices(slug).reviews?.markOpenedGoogle(restaurant, stored.id);
    return copying;
  }, [googleUrl, stored, slug, restaurant, remember]);

  /** The guest's answer to "Did you post it on Google?". "Not yet" is remembered too, and the question comes again the next time they open Google. */
  const answer = React.useCallback(
    (posted: boolean) => {
      setAsking(false);
      if (!stored) return;
      remember({ ...stored, googleAnswered: true, googlePosted: stored.googlePosted || posted });
      if (posted) void getServices(slug).reviews?.markPostedGoogle(restaurant, stored.id);
    },
    [stored, slug, restaurant, remember],
  );

  return { available, canRate, needsScan, closeScan: () => setNeedsScan(false), stored, googleUrl, open, setOpen, startRating, start, submit, openGoogle, asking, answer };
}

export type GuestReview = ReturnType<typeof useGuestReview>;
