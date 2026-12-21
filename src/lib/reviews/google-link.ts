// The owner's "Google review link" field. They may paste the link Google Business Profile gives under "Get more reviews" (g.page/r/…/review), a
// Google Maps share link, a full write-a-review link, or just the Place ID ("ChIJ…"). Whatever they paste is turned into one https link on a
// Google host; the database checks the same hosts (restaurants_google_review_url_check), so keep the two lists in step.

const HOSTS = ['search.google.com', 'g.page', 'maps.app.goo.gl', 'www.google.com', 'google.com', 'goo.gl'] as const;
const PLACE_ID = /^(ChIJ|GhIJ|Ei)[A-Za-z0-9_-]{12,}$/;
const MAX_LENGTH = 300;

export type GoogleLinkResult = { ok: true; url: string | null } | { ok: false; reason: 'invalid' };

/** Google's own "write a review" page for a place. */
export const writeReviewUrl = (placeId: string) => `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;

/** True for an https link on a Google host (what the database accepts). */
export function isGoogleReviewUrl(value: string): boolean {
  if (value.length > MAX_LENGTH || /\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && (HOSTS as readonly string[]).includes(url.hostname) && url.pathname.length > 1;
  } catch {
    return false;
  }
}

/** Empty input clears the link (`url: null`). */
export function normalizeGoogleReviewLink(input: string): GoogleLinkResult {
  const text = input.trim();
  if (!text) return { ok: true, url: null };
  if (PLACE_ID.test(text)) return { ok: true, url: writeReviewUrl(text) };
  // "g.page/r/abc/review" pasted without the scheme.
  const withScheme = /^https?:\/\//i.test(text) ? text : /^[a-z0-9.-]+\.[a-z]{2,}\//i.test(text) ? `https://${text}` : text;
  // A plain-http Google link is upgraded; every Google host serves https.
  const secure = withScheme.replace(/^http:\/\//i, 'https://');
  return isGoogleReviewUrl(secure) ? { ok: true, url: secure } : { ok: false, reason: 'invalid' };
}
