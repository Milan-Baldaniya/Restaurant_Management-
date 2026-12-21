// The Reviews screen's pure parts: the four numbers on top and the filters, so they can be tested without a browser.
import type { AdminReview } from '@/lib/services/types';

export type ReviewFilter = 'all' | 'low' | 'google';
export type ReviewRange = '7' | '30' | 'all';

const DAY_MS = 86_400_000;

export interface ReviewStats {
  total: number;
  /** One decimal, or null when there is nothing to average. */
  average: number | null;
  /** Guests who opened Google's review page (it proves nothing about a review being posted). */
  opened: number;
  /** Guests who then said they posted it: their own word, which Google cannot confirm. */
  posted: number;
  /** Ratings in the last 7 days. */
  lastWeek: number;
}

/** The numbers over everything in the list (not over the current filter, so the top does not jump when the filter changes). */
export function summarize(reviews: readonly AdminReview[], now: number): ReviewStats {
  const total = reviews.length;
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  return {
    total,
    average: total === 0 ? null : Math.round((sum / total) * 10) / 10,
    opened: reviews.filter((r) => r.googleOpenedAt !== null || r.googlePostedAt !== null).length,
    posted: reviews.filter((r) => r.googlePostedAt !== null).length,
    lastWeek: reviews.filter((r) => now - new Date(r.reviewedAt).getTime() <= 7 * DAY_MS).length,
  };
}

export function filterReviews(reviews: readonly AdminReview[], filter: ReviewFilter, range: ReviewRange, now: number): AdminReview[] {
  const days = range === 'all' ? null : Number(range);
  return reviews.filter((r) => {
    if (days !== null && now - new Date(r.reviewedAt).getTime() > days * DAY_MS) return false;
    if (filter === 'low') return r.rating <= 3;
    if (filter === 'google') return r.googleOpenedAt !== null || r.googlePostedAt !== null;
    return true;
  });
}

/** An ISO time as the value of an `<input type="datetime-local">` (in the browser's own zone), and back. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(value: string): string | null {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
