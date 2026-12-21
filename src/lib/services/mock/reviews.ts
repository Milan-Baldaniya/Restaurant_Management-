// The demo restaurant's guest reviews, over the shared demo database (db.ts): what a guest sends from the menu and what the owner manages in the
// back office. It follows the same rules as the database functions (supabase/migrations/20261221120000_guest_reviews.sql): a real, active table is
// needed, one review per device per 12 hours (a repeat within 30 minutes edits it), and a guest's own stars and words are never edited by the owner.
import { getGuestKey } from '@/lib/guest-session';
import type { AdminReview, AdminService, GuestReviewService, ReviewDraft } from '../types';
import { readDb, updateDb } from './db';
import type { StoredReview } from './review-seed';

const REPEAT_EDIT_MS = 30 * 60_000;
const ONE_PER_DEVICE_MS = 12 * 60 * 60_000;
const uid = () => `review-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const publicPart = ({ guestKey: _guestKey, ...review }: StoredReview): AdminReview => review;
const byNewest = (a: StoredReview, b: StoredReview) => b.reviewedAt.localeCompare(a.reviewedAt);

export const mockGuestReviews: GuestReviewService = {
  async submit(_restaurant, input) {
    const comment = input.comment.trim();
    const name = input.name.trim();
    if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5 || comment.length > 500 || name.length > 60) return { ok: false, reason: 'invalid' };
    const db = readDb();
    const table = db.tables.find((t) => t.number === input.table.number);
    if (!table || !table.isActive) return { ok: false, reason: 'unavailable' };

    const key = getGuestKey();
    const now = Date.now();
    const previous = db.reviews.filter((r) => r.source === 'guest' && r.guestKey === key && now - new Date(r.reviewedAt).getTime() < ONE_PER_DEVICE_MS).sort(byNewest)[0];
    if (previous) {
      if (now - new Date(previous.reviewedAt).getTime() >= REPEAT_EDIT_MS) return { ok: false, reason: 'throttled' };
      updateDb((d) => {
        const row = d.reviews.find((r) => r.id === previous.id);
        if (row) Object.assign(row, { rating: input.rating, comment: comment || null, guestName: name || null });
      });
      return { ok: true, id: previous.id };
    }

    const id = uid();
    updateDb((d) => {
      d.reviews.unshift({
        id, rating: input.rating, comment: comment || null, guestName: name || null, tableNumber: input.table.number, source: 'guest', ownerNote: null,
        reviewedAt: new Date(now).toISOString(), googleOpenedAt: null, googlePostedAt: null, guestKey: key,
      });
    });
    return { ok: true, id };
  },

  async markOpenedGoogle(_restaurant, reviewId) {
    const key = getGuestKey();
    updateDb((d) => {
      const row = d.reviews.find((r) => r.id === reviewId && r.guestKey === key);
      if (row && !row.googleOpenedAt) row.googleOpenedAt = new Date().toISOString();
    });
  },

  async markPostedGoogle(_restaurant, reviewId) {
    const key = getGuestKey();
    updateDb((d) => {
      const row = d.reviews.find((r) => r.id === reviewId && r.guestKey === key);
      if (!row) return;
      row.googleOpenedAt ??= new Date().toISOString();
      row.googlePostedAt ??= new Date().toISOString();
    });
  },
};

function checked(draft: ReviewDraft) {
  if (!Number.isInteger(draft.rating) || draft.rating < 1 || draft.rating > 5) throw new Error('rating-invalid');
  if (draft.comment.trim().length > 500 || draft.ownerNote.trim().length > 500) throw new Error('comment-too-long');
  if (draft.guestName.trim().length > 60) throw new Error('name-too-long');
  const at = new Date(draft.reviewedAt);
  if (Number.isNaN(at.getTime()) || at.getTime() > Date.now() + 5 * 60_000) throw new Error('date-invalid');
  return { comment: draft.comment.trim() || null, guestName: draft.guestName.trim() || null, ownerNote: draft.ownerNote.trim() || null, reviewedAt: at.toISOString() };
}

export const adminReviews: Pick<AdminService, 'reviews'> = {
  reviews: {
    async list() {
      return [...readDb().reviews].sort(byNewest).map(publicPart);
    },

    async save(_restaurant, draft) {
      const fields = checked(draft);
      if (!draft.id) {
        const row: StoredReview = { id: uid(), rating: draft.rating, source: 'manual', tableNumber: null, googleOpenedAt: null, googlePostedAt: null, guestKey: null, ...fields };
        updateDb((d) => void d.reviews.unshift(row));
        return publicPart(row);
      }
      let saved: StoredReview | undefined;
      updateDb((d) => {
        const row = d.reviews.find((r) => r.id === draft.id);
        if (!row) throw new Error('not-found');
        // The same rule the database holds: a guest's stars, words, name and time stay as written; only the private note changes.
        if (row.source === 'manual') Object.assign(row, { rating: draft.rating, ...fields });
        else row.ownerNote = fields.ownerNote;
        saved = row;
      });
      return publicPart(saved as StoredReview);
    },

    async delete(_restaurant, id) {
      updateDb((d) => {
        d.reviews = d.reviews.filter((r) => r.id !== id);
      });
    },
  },
};
