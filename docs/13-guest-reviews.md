# Guest reviews: rate on the menu, hand off to Google, the owner manages them

Built 2026-12-21. A guest who scanned a table's QR can rate the restaurant on the menu. Every guest who rates is then offered the same "Post on Google too" button, which opens Google's own write-a-review page. The owner sees every rating in the back office (Reviews), with the table, date and time and whether the guest opened Google, and can add, annotate and delete.

## What it does not do, on purpose

- **It never posts to Google, and never claims it knows.** No app can post a review for a guest; the guest posts it on Google themselves. Opening Google's page proves nothing, so we record two different things: `google_opened_at` (the guest tapped the button) and `google_posted_at` (the guest answered "Yes, I posted" to the question the menu asks when they come back, or when the page loads fresh with the answer still owed). The Reviews screen says "Opened Google at 8:42 pm, not confirmed" or "Says posted on Google at 8:50 pm": the guest's own word, never Google's.
- **No review gating.** The Google button shows after any rating, 1 to 5 stars. Google's policy forbids steering only happy guests to Google.
- **No public star average** on the menu: the ratings are private feedback, and nothing is claimed that cannot be verified.
- **No Google API, no key, no billing.** Reading Google's own reviews back (Places API: only the latest 5; Business Profile API: needs each owner's OAuth and Google approval) is not built. Ask before building it.

## Where it shows (guest menu v2)

- **A star button in the top bar** (`TopBar.tsx`, `review-button`) took the place of the search button, so the bar still holds three buttons (star, cart, more) and the name keeps its room. It opens the rating sheet. **The search is now a bar that is always shown right under the top bar** (`SearchRow.tsx`; it no longer takes the focus by itself, Escape or the clear button empties it). Free menus have both.
- **Review card at the end of `<main>`** (`ReviewCard.tsx`): same raised panel as the docked order panel, inside the page's column, so it inherits the `pb-28`/`pb-12` bottom reserve and never sits under the sticky cart bar. Five stars (48px targets, 5 x 48 = 240 fits the 312px phone column). A tapped star opens the sheet with that rating chosen.
- **Order page** (`SuccessPage.tsx`, `OrderReviewPrompt.tsx`): when the order is completed, "Enjoyed your meal? Rate us". The review is then linked to the order.
- **Not added:** a 4th top-bar icon (the bar's side columns are about 140px at 360px; the star replaced the search button instead) and any floating button (it would sit on the cart bar).
- Offered only when the restaurant's `reviews` module is on **and** the guest came through a table link (`entry.table`). `useGuestReview.ts` holds that rule; the database holds the real one.

## Data (migrations `20261221120000_guest_reviews.sql` and `20261221120100_guest_reviews_enable.sql`)

Two files on purpose. The deployed back office crashes on a module key it has no icon for (`MODULE_CATALOG[key].icon`), so: apply the first file (additive: a column, a table, two functions, a wider check), deploy the build that knows `reviews`, **then** apply the enable file (turns the module on for every restaurant, new ones included, through `app.apply_plan`).

- `restaurants.google_review_url`: https link on a Google host only (check constraint). Set in Settings > General > Google reviews. The owner pastes a Place ID (`ChIJ...`) or the link from Google Business Profile > Get more reviews; `src/lib/reviews/google-link.ts` turns it into one link (the database list of hosts must match its list).
- `guest_reviews`: rating 1 to 5, comment and name (<= 500 / 60), `table_number`, optional `order_id`, `guest_key` (device), `source` ('guest' | 'manual'), `owner_note`, `reviewed_at`, `google_opened_at`. No access for `anon`; owners/managers read and write under RLS with the module check.
- `guest_submit_review(...)` (anon): needs an active table of that restaurant (the "scanned the QR" proof), rating 1 to 5, length caps; one review per device per restaurant per 12 h (a repeat within 30 minutes edits the same row); at most 30 per table per hour.
- `guest_review_opened_google(review, guest_key)` (anon): sets `google_opened_at` only for the device that wrote the review.
- `guest_review_posted_google(review, guest_key)` (anon, migration `20261221130000_guest_reviews_posted.sql`): sets `google_posted_at` (and `google_opened_at` if missing), same device rule. The guard trigger locks both columns for the owner. Apply this migration BEFORE deploying code that reads `google_posted_at`.
- `guest_entry` also returns `features.reviews` and `googleReviewUrl`.
- A guest-written row is locked for the owner (trigger `app.guest_reviews_guard`): only `owner_note` changes; delete is allowed. A manual row (`source = 'manual'`, added by the owner) is fully editable. The owner cannot insert a `source = 'guest'` row.
- Rollback: `supabase/rollbacks/20261221120000_guest_reviews.down.sql` (deletes every stored review).

## Which Google link works best

`google_review_url` may be any link on a Google host. Best: Google's own write-a-review link (`https://search.google.com/local/writereview?placeid=ChIJ...`, or the `g.page/r/.../review` link from Google Business Profile > Get more reviews), which opens the review form directly. A plain Maps link or a Maps search link only opens the place or the search results: the guest must then find "Write a review" themselves. **The owner (or the operator) pastes the business's normal Google Maps "Share" link (`maps.app.goo.gl/...`) in Settings > General > Google reviews**: on save, `POST /api/admin/google-place` follows it (Google Maps addresses only, six hops, eight seconds, signed-in staff only), reads the Place ID and stores Google's direct review link, which then shows in the field; if Google does not answer, the pasted link is kept as it is. The same from the command line: `node scripts/set-google-link.mjs <slug> <Maps link>` (it prints the business's name on Google: check it is the right one, a generic name such as "Patel Dosa" can match another shop). A bare code such as `NCgunpezZTaVc1367` is not enough: paste the whole link. A restaurant's Place ID comes from its Maps link: the `0x...:0x...` pair in the resolved URL becomes the Place ID (protobuf of the two 64-bit numbers, little-endian, base64url). Finding a Place ID from a name needs the Places API (a key and billing), which is not built.

## Back office

`/admin/reviews` (`ReviewsAdminPage.tsx`, module `reviews`, after Offers): four numbers (average, ratings, opened Google, last 7 days), a filter (All, 1 to 3 stars, Opened Google) and a period, then each rating with who, table, date and time in the restaurant's time zone. Add review (manual entry), edit (note only on a guest row), delete. A banner asks for the Google link while it is empty. New ratings appear within 30 seconds (the page re-reads).

## Demo

The demo restaurants (`/r/demo`, `/r/demo-menu`) run all of it on browser storage (`mock/reviews.ts`, six starting reviews, `DB_VERSION` 5). The demo's Google link is a made-up Place ID.

## Languages

`guestReview` and `adminReviews` in English, Hindi and Gujarati, written by hand: they need a native read before the owner shows them to customers.

## Tests

`tests/db/reviews.test.mjs` (RLS, throttles, locked rows, link check), `tests/unit/review-link.test.mjs`, `tests/unit/admin-reviews.test.mjs`, `tests/e2e/guest-review.spec.ts`, `tests/e2e/admin-reviews.spec.ts`. The module lists in `tests/db/plans.test.mjs` and `tests/db/tenancy.test.mjs` now include `reviews`.
