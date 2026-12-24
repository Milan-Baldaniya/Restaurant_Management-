// What this device remembers of the rating it gave a restaurant, so the menu says "You rated us 4 out of 5" instead of asking again. It matches the
// database's own rule (one review per device per restaurant per 12 hours): after that the memory is dropped and the card asks again. localStorage can be
// blocked or full; every read and write is guarded, and the menu works without it.

export interface StoredReview {
  id: string;
  /** 1 to 5. */
  rating: number;
  comment: string;
  /** When it was sent (ms). */
  at: number;
  /** The guest opened Google's review page from this device. */
  googleOpened: boolean;
  /** The guest said they posted it. */
  googlePosted: boolean;
  /** The guest has answered "Did you post it?" for the last time they opened Google (so it is asked once per visit to Google). */
  googleAnswered: boolean;
}

export const REVIEW_MEMORY_MS = 12 * 60 * 60 * 1000;

// The table this device last scanned at this restaurant. The menu keeps the table per tab (sessionStorage), so a new tab or a saved link opens without one; a guest who
// scanned the code a little while ago can still rate. Twelve hours, like the rule of one review per device.
const tableKey = (slug: string) => `rm:v1:review-table:${slug}`;

export function readRememberedTable(slug: string, now = Date.now()): { id: string; number: number; isParcel: boolean } | null {
  try {
    const raw = window.localStorage.getItem(tableKey(slug));
    if (!raw) return null;
    const value = JSON.parse(raw) as { id?: unknown; number?: unknown; isParcel?: unknown; at?: unknown };
    if (typeof value.id !== 'string' || !Number.isInteger(value.number) || typeof value.at !== 'number' || now - value.at >= REVIEW_MEMORY_MS) return null;
    return { id: value.id, number: value.number as number, isParcel: value.isParcel === true };
  } catch {
    return null;
  }
}

export function writeRememberedTable(slug: string, table: { id: string; number: number; isParcel: boolean }): void {
  try {
    window.localStorage.setItem(tableKey(slug), JSON.stringify({ ...table, at: Date.now() }));
  } catch {
    /* storage blocked: a new tab will ask for the scan again */
  }
}

const key = (slug: string) => `rm:v1:review:${slug}`;

export function readStoredReview(slug: string, now = Date.now()): StoredReview | null {
  try {
    const raw = window.localStorage.getItem(key(slug));
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<StoredReview>;
    const valid =
      typeof value.id === 'string' && Number.isInteger(value.rating) && (value.rating as number) >= 1 && (value.rating as number) <= 5 && typeof value.at === 'number' && typeof value.comment === 'string';
    if (!valid || now - (value.at as number) >= REVIEW_MEMORY_MS) return null;
    return { id: value.id as string, rating: value.rating as number, comment: value.comment as string, at: value.at as number, googleOpened: value.googleOpened === true, googlePosted: value.googlePosted === true, googleAnswered: value.googleAnswered !== false };
  } catch {
    return null;
  }
}

export function writeStoredReview(slug: string, review: StoredReview | null): void {
  try {
    if (review) window.localStorage.setItem(key(slug), JSON.stringify(review));
    else window.localStorage.removeItem(key(slug));
  } catch {
    /* storage blocked: the card simply asks again next visit */
  }
}
