// The demo restaurant's starting reviews (kept apart from reviews.ts so db.ts can seed a fresh demo without importing the service that reads it).
import type { AdminReview } from '../types';

/** A review as the demo stores it: the public fields, plus the device that wrote it (never shown). */
export type StoredReview = AdminReview & { guestKey: string | null };

/** Seed rows for a fresh demo, so the page is not empty. Times are relative to `now`, so they always look recent. */
export function seedReviews(now: number): StoredReview[] {
  const at = (hoursAgo: number) => new Date(now - hoursAgo * 3_600_000).toISOString();
  const row = (id: string, hoursAgo: number, rating: number, comment: string | null, guestName: string | null, tableNumber: number | null, opened: number | null, source: 'guest' | 'manual' = 'guest', posted = false): StoredReview => ({
    id, rating, comment, guestName, tableNumber, source, ownerNote: null, reviewedAt: at(hoursAgo), googleOpenedAt: opened === null ? null : at(opened),
    googlePostedAt: posted && opened !== null ? at(opened - 0.05) : null, guestKey: null,
  });
  return [
    row('demo-review-1', 2, 5, 'Crisp dosa and quick service. Will come again.', 'Meera', 4, 1.9, 'guest', true),
    row('demo-review-2', 5, 4, 'Tasty food, a little wait on a busy evening.', null, 2, null),
    row('demo-review-3', 26, 5, null, 'Ketan', 7, 25.5),
    row('demo-review-4', 30, 2, 'The pav bhaji was cold when it came.', null, 3, null),
    row('demo-review-5', 52, 5, 'Best thali in the area.', 'Mr Shah', null, null, 'manual'),
    row('demo-review-6', 75, 4, null, null, 5, null),
  ];
}
