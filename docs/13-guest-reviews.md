# Guest reviews: rate on the menu, hand off to Google, the owner manages them

Built 2026-12-21. A guest who scanned a table's QR can rate the restaurant on the menu. Every guest who rates is then offered the same "Post on Google too" button, which opens Google's own write-a-review page. The owner sees every rating in the back office (Reviews), with the table, date and time and whether the guest opened Google, and can add, annotate and delete.

## What it does not do, on purpose

- **It never posts to Google.** No app can post a review for a guest; the guest posts it on Google themselves. We record that they *opened* Google's page (`google_opened_at`), never that they posted. The Reviews screen says "Opened Google", not "Posted on Google".
- **No review gating.** The Google button shows after any rating, 1 to 5 stars. Google's policy forbids steering only happy guests to Google.
- **No public star average** on the menu: the ratings are private feedback, and nothing is claimed that cannot be verified.
- **No Google API, no key, no billing.** Reading Google's own reviews back (Places API: only the latest 5; Business Profile API: needs each owner's OAuth and Google approval) is not built. Ask before building it.

## Where it shows (guest menu v2)

- **Review card at the end of `<main>`** (`ReviewCard.tsx`): same raised panel as the docked order panel, inside the page's column, so it inherits the `pb-28`/`pb-12` bottom reserve and never sits under the sticky cart bar. Five stars (48px targets, 5 x 48 = 240 fits the 312px phone column). A tapped star opens the sheet with that rating chosen.
- **"Rate us" row in the three-dot menu** (`MoreMenu.tsx`), outside the ordering block, so the Free menu has it.
- **Order page** (`SuccessPage.tsx`, `OrderReviewPrompt.tsx`): when the order is completed, "Enjoyed your meal? Rate us". The review is then linked to the order.
- **Not added:** a 4th top-bar icon (the bar's side columns are about 140px at 360px and already hold search, cart and more) and any floating button (it would sit on the cart bar).
- Offered only when the restaurant's `reviews` module is on **and** the guest came through a table link (`entry.table`). `useGuestReview.ts` holds that rule; the database holds the real one.

## Data (migrations `20261221120000_guest_reviews.sql` and `20261221120100_guest_reviews_enable.sql`)

Two files on purpose. The deployed back office crashes on a module key it has no icon for (`MODULE_CATALOG[key].icon`), so: apply the first file (additive: a column, a table, two functions, a wider check), deploy the build that knows `reviews`, **then** apply the enable file (turns the module on for every restaurant, new ones included, through `app.apply_plan`).

- `restaurants.google_review_url`: https link on a Google host only (check constraint). Set in Settings > General > Google reviews. The owner pastes a Place ID (`ChIJ...`) or the link from Google Business Profile > Get more reviews; `src/lib/reviews/google-link.ts` turns it into one link (the database list of hosts must match its list).
- `guest_reviews`: rating 1 to 5, comment and name (<= 500 / 60), `table_number`, optional `order_id`, `guest_key` (device), `source` ('guest' | 'manual'), `owner_note`, `reviewed_at`, `google_opened_at`. No access for `anon`; owners/managers read and write under RLS with the module check.
- `guest_submit_review(...)` (anon): needs an active table of that restaurant (the "scanned the QR" proof), rating 1 to 5, length caps; one review per device per restaurant per 12 h (a repeat within 30 minutes edits the same row); at most 30 per table per hour.
- `guest_review_opened_google(review, guest_key)` (anon): sets `google_opened_at` only for the device that wrote the review.
- `guest_entry` also returns `features.reviews` and `googleReviewUrl`.
- A guest-written row is locked for the owner (trigger `app.guest_reviews_guard`): only `owner_note` changes; delete is allowed. A manual row (`source = 'manual'`, added by the owner) is fully editable. The owner cannot insert a `source = 'guest'` row.
- Rollback: `supabase/rollbacks/20261221120000_guest_reviews.down.sql` (deletes every stored review).

## Back office

`/admin/reviews` (`ReviewsAdminPage.tsx`, module `reviews`, after Offers): four numbers (average, ratings, opened Google, last 7 days), a filter (All, 1 to 3 stars, Opened Google) and a period, then each rating with who, table, date and time in the restaurant's time zone. Add review (manual entry), edit (note only on a guest row), delete. A banner asks for the Google link while it is empty. New ratings appear within 30 seconds (the page re-reads).

## Demo

The demo restaurants (`/r/demo`, `/r/demo-menu`) run all of it on browser storage (`mock/reviews.ts`, six starting reviews, `DB_VERSION` 5). The demo's Google link is a made-up Place ID.

## Languages

`guestReview` and `adminReviews` in English, Hindi and Gujarati, written by hand: they need a native read before the owner shows them to customers.

## Tests

`tests/db/reviews.test.mjs` (RLS, throttles, locked rows, link check), `tests/unit/review-link.test.mjs`, `tests/unit/admin-reviews.test.mjs`, `tests/e2e/guest-review.spec.ts`, `tests/e2e/admin-reviews.spec.ts`. The module lists in `tests/db/plans.test.mjs` and `tests/db/tenancy.test.mjs` now include `reviews`.
