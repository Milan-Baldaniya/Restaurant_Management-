# Multi-tenant architecture (live Supabase)

Status: implemented and verified against the live project (2026-12-01, updated 2026-12-02). The restaurant "Patel Fastfood" in the live project is demo data; there are no real customers yet. This is the reference for how the system is shaped, why, how to
run and extend it, and what it deliberately does not do yet. The SQL is in `supabase/migrations/`, which is the source of truth.

## 1. The shape in one page

```
 Guest phone (no account)                Staff browser (cookie session)
        |                                         |
        |  public key                             |  public key + the person's JWT
        v                                         v
   guest_* functions                  tables (row-level security)  +  staff functions
   (validate, price on the server)    + Realtime (kitchen)            + /api/admin/staff/* (service key)
        \________________________________  ______/
                                         \/
                       Postgres: one schema, every row carries restaurant_id
```

* **One database, many restaurants** ("tenants"). Every tenant table has `restaurant_id`; the policies decide who may touch which row.
* **Nobody uses the database directly except through a door built for them.** The public (anon) key has **no table privileges at all**.
  Guests use `guest_*` functions; staff use their own sign-in, which row-level security (RLS) checks on every row.
* **The server never trusts the browser for money.** `place_order` looks every price up in the menu, applies the offer and GST, numbers the
  order, and stores the result. A forged price, a negative quantity, another restaurant's dish id or a sold-out dish is refused.
* **The app has one service layer** (`src/lib/services`). The slug `demo` is an in-browser demo; every other slug is live. Pages only know
  the contracts in `types.ts`, so both behave the same.

## 2. Roles

| | owner | manager | kitchen | waiter |
|---|:-:|:-:|:-:|:-:|
| See orders, move them forward, hold, tick the prep list, acknowledge waiter calls | yes | yes | yes | yes |
| Dashboard, order history, activity log | yes | yes | | |
| Menu, offers, tables and QR codes, restaurant settings | yes | yes | | |
| Team: invite, change role, switch off | yes | yes, but never an owner | | |
| Make or remove an owner | yes | | | |

Rules the database enforces (not just the screens): the last active owner can't be demoted or switched off; nobody switches themselves off;
a manager can't change an owner or create one; a switched-off member loses access on their very next request even with a valid token.
A person can belong to several restaurants (a chain owner) with a different role in each.

## 3. Data model

| Table | What | Notable rules |
|---|---|---|
| `restaurants` | the tenant: name, slug, logo, brand colour, currency, GST (bps), languages, time zone, `require_table_token` | slug is permanent (printed on QR codes); `demo`, `admin`, `kitchen`, `api`, `auth` are reserved |
| `restaurant_users` | membership: user, restaurant, role, active, name, email | one row per user per restaurant; direct writes are not granted |
| `categories`, `menu_items` | the menu; Hindi/Gujarati live in `translations` JSON, so a new language needs no migration | a dish can only sit in a category of its own restaurant (composite foreign key); deleting a dish never fails because of old orders |
| `tables` | dining tables and, where one was made, the takeaway counter (number 0), each with a secret `qr_token`. A new restaurant starts with none: the owner adds the ones he prints (docs/14-qr-scan-analytics.md) | rotating the token invalidates printed codes at once |
| `offers` | promo codes: percent, minimum, cap, on/off, validity window, redemption limit | counted atomically inside `place_order` |
| `orders`, `order_items` | an order and its lines; money columns are frozen after creation | `total = subtotal - discount + tax` is a table constraint; per-restaurant order numbers never gap; an idempotency key makes a retried tap one order |
| `order_counters` | next order number per restaurant | no policy: only functions touch it |
| `waiter_calls` | "call the waiter" requests | written by a function (45 s throttle per table), acknowledged by a function that records who |
| `restaurant_modules` | the screens a restaurant has, their order and names | restaurants cannot write it; every new restaurant gets all nine |
| `audit_log` | who changed what (menu, offers, tables, team, settings) | written by triggers, readable by owners and managers |
| storage bucket `media` | dish photos and logos, public read | only owners/managers of the restaurant named by the first folder of the path may write; 2 MB; png/jpeg/webp |

### Plans: what the company sells

Two packages. **Free ("QR menu")**: the owner manages the menu, offers, tables with QR codes, settings and the activity log. No orders, no kitchen screen, no staff.
A guest who scans a QR code gets the menu and nothing else: no name or mobile page, no cart, no waiter call. **Pro (paid)**: everything, including order history,
the kitchen display, **GST tax invoices** and staff. `restaurants.plan` ("free" or "pro") sets the restaurant's modules, and the server also enforces it: a Free
restaurant's `place_order` and `call_waiter` are refused even if called directly. A restaurant cannot change its own plan. New restaurants (including self-serve
`create_restaurant`) start on Free.

### The company portal (`/platform`)

The company's own people (`platform_staff`) have a separate portal for managing customers like a small CRM: create a restaurant on a plan, with its owner's account
and a one-time sign-in link; change plan; fine-tune or rename individual modules; suspend or reactivate (a suspended customer's QR codes stop working); keep contact
details, source, trial end date and private notes (`platform_accounts`, which restaurants can never read). It uses only the `platform_*` functions, each of which
checks that the caller is company staff; no table is opened to them. Add a person to the company team with
`node scripts/tenants.mjs platform-staff <email> owner`; change a plan from a script with `node scripts/tenants.mjs plan <slug> free|pro`.

### Invoices

A tax invoice per served order (`invoice_issue`), numbered per restaurant per financial year (April to March) as `PREFIX/YY-YY/NNNNNN`, at most 16 characters (the legal
limit). The tax is split CGST + SGST, or IGST for a business buyer in another state; the seller's details are copied onto the invoice. It needs the restaurant's legal
name, GSTIN, address and state (Settings, "Business and tax details"). **Have an accountant review** the SAC code (996331), the rounding of the CGST/SGST split and the
wording before real use.

### Modules: which screens a restaurant has

A **module** is one built screen of the back office (overview, orders, menu, offers, tables, staff, activity, settings) or the kitchen display. The table
`restaurant_modules` says, per restaurant, which are on, in what order, and under what name (`label` per language; empty means the standard name). The sidebar is
built from it, so a restaurant given three modules sees three. It is **enforced in the database**, not only hidden: without "offers" no offer can be created,
guests are shown none and a promo code is refused; without "orders" the history function refuses; and so on for every module. A module with no row is off, so a
module added later is opt-in. A restaurant cannot change its own modules; the platform operator does:

```
node scripts/tenants.mjs modules <slug>                                 # show
node scripts/tenants.mjs modules <slug> overview,menu=Dishes,settings   # only these, in this order, "menu" shown as "Dishes"
node scripts/tenants.mjs modules <slug> all                             # everything, standard names
```

## 4. Functions (the API surface)

Guest (callable with the public key): `guest_entry`, `guest_menu`, `guest_offers`, `place_order`, `guest_orders`, `call_waiter`.
A guest proves ownership of their orders with a long random key their device generates; the old "mobile number header" is gone.

Staff (signed in; each checks the caller's role itself): `kitchen_snapshot`, `kitchen_toggle_checked`, `kitchen_ack_waiter`,
`admin_overview` (the dashboard, in the restaurant's own time zone), `admin_orders` (filter, search, keyset paging), `staff_list`,
`staff_change`, `staff_can_invite`, `categories_reorder`, `items_reorder`, `menu_import` (spreadsheet import, bad rows reported),
`tables_list`, `tables_add`, `tables_set_active`, `tables_rotate`, `create_restaurant`.
Service-key only: `staff_add_member`.

Order status can only move forward (skipping steps is fine) or to cancelled; a closed order is frozen. `accepted_at` and `closed_at` are
written by the database clock, so two kitchen screens always agree.

## 5. Sign-in and route protection

* Staff sign in with email and password; the session is a **cookie**, so the server sees it too.
* `src/middleware.ts` sends any request to `/admin/*` or `/kitchen/*` without a valid session to `/admin/login?next=...` before a page is served.
  It decides **only** "signed in or not". Who may see what is decided by RLS, so a mistake in the middleware cannot leak another restaurant.
* `StaffProvider` then picks the right area for the person's role and loads the restaurant (and lets a multi-restaurant person switch).
* **Inviting staff**: `POST /api/admin/staff/invite` checks, *as the signed-in person*, that they may invite that role, then uses the service key to
  create the account and returns a one-time link (`/auth/confirm` exchanges it for a session and leads to `/admin/set-password`).
  We return a link instead of sending email because the project's built-in mailer is limited to 2 messages an hour; add custom SMTP and the
  same route can send it. Links last 1 hour and work once (Supabase advises under an hour); a manager can mint a fresh one at any time.
* The demo accounts exist only in the browser; demo sign-in leaves a harmless `rm-demo` cookie so the middleware lets a demo visitor reach the
  page's own check. It grants nothing on live data.

## 6. Realtime and scale

* **Kitchen**: one `kitchen_snapshot` call, then Supabase Realtime (`postgres_changes` filtered by restaurant, under RLS) triggers a re-read within
  about a quarter of a second. A 20 s poll covers dropped connections and becomes 5 s when Realtime is down. Hidden tabs refresh when shown.
* **Guests** are anonymous, so Realtime (which needs a role) is not used: their order screen polls every 5 s while something is open, every 20 s
  when all is done, and sleeps in a hidden tab. The poll is one cheap indexed function call.
* **Indexes** exist for every hot path: orders by restaurant and time, open orders only (partial index), guest key, order lines by order, dishes by
  restaurant/category/sort, open waiter calls.
* **Lists never load everything**: order history uses keyset paging (stable even while new orders arrive); the menu screen filters and shows
  50 dishes per category at a time; the dashboard is computed in the database.
* Growth path when one restaurant becomes very large: partition `orders` by month, archive old `audit_log`, move kitchen analytics beyond the
  newest 200 closed orders to a database aggregate. None of this changes the contracts.

### Measured, not assumed

Loaded into a test restaurant: **100,000 orders, 300,000 order lines, 312 dishes, a year of history.** Database execution time per call, median of 3
(`EXPLAIN ANALYZE`, signed in as that restaurant's owner):

| Screen / call | Time |
|---|---|
| Dashboard (`admin_overview`) | 17 ms |
| Order history, last 7 days (the screen's default) | 17 ms |
| Order history, all time, newest 50 | 113 ms (the summary line counts every match; it grows with the restaurant) |
| Order history, deep page (keyset) | 113 ms |
| Order history, search by order number | 32 ms (was 547 ms before the trigram/number-lookup fix) |
| Order history, search by guest name | 45 ms (was 547 ms) |
| Order history, search by dish name ("paneer" matches ~a fifth of all orders) | 227 ms (was 633 ms) |
| Kitchen board (`kitchen_snapshot`: open orders + 200 recent closed) | 40-125 ms |
| Guest menu with 312 dishes | 19 ms |
| A guest's own orders | 5 ms |

Correctness under load (tests/db/integrity.test.mjs): 40 guests ordering in the same instant get 40 distinct, gap-free numbers; one tap sent 25 times
at once is one order; a promo limited to 5 uses is used exactly 5 times by 30 simultaneous guests; 1,800 random baskets are priced identically by
the cart (browser) and the database, to the paisa. (That last test found a real bug in the first version of the cart maths, now fixed: floating point
rounded ₹275.025 down where the database rounds it up.)

## 7. Running it

```
node scripts/tenants.mjs list                          # all restaurants and team sizes
node scripts/tenants.mjs create <slug> "<Name>" <owner-email> [password]
node scripts/tenants.mjs add-user <slug> <email> <owner|manager|kitchen|waiter> [password]
node scripts/tenants.mjs grant <slug> <existing-email> <role>
node scripts/tenants.mjs e2e-setup [names]             # isolated test restaurants (e2e-*), never real ones
npm run test:db                                        # 57 checks against the live project: isolation, roles, tamper-proofing, concurrency, money parity
npm run test:e2e                                       # browser tests (demo restaurant + the e2e-* live ones)
```

Migrations are plain SQL in `supabase/migrations/` (also recorded in the project's `supabase_migrations` history, so the Supabase CLI sees
the database as up to date). Apply a new one with the Management API or `supabase db push`. They are additive; the first one back-filled the
existing 116 orders (numbered by time, `subtotal = old total`, `tax = 0`, because the old total never included GST).

## 8. Deployment checklist

1. Environment variables on the host (Vercel): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, **`SUPABASE_SERVICE_ROLE_KEY`
   (server only, never `NEXT_PUBLIC_`)**, `NEXT_PUBLIC_SITE_URL` (the public address, used in invite links), `NEXT_PUBLIC_DEMO_LOGIN=false`.
2. Supabase Auth: set **Site URL** to the real address (it currently points at another project), keep "Confirm email" on, add your own SMTP
   (the built-in one allows 2 emails an hour, which also limits password resets and self-service sign-up).
3. Decide the sign-up policy: today anyone can create an auth account, but cannot confirm it without email, so tenants are created by the operator
   (`scripts/tenants.mjs create`). Turn on custom SMTP and add a sign-up screen when self-service is wanted; `create_restaurant` is ready.
4. Put rate limiting in front of the guest functions (edge WAF); the database already limits one device to 12 orders an hour.

## 9. Known limits (honest list)

* Legacy orders (before 2026-12-01) have no guest key, so a guest cannot re-open them; their totals are the old pre-tax totals.
* Replaced photos are not deleted from storage. `audit_log` is not pruned.
* No payment gateway: payment method is recorded (cash/UPI) and status stays `pending` unless set elsewhere.
* Hindi and Gujarati interface text is machine-written and needs native review.
* **Dependencies:** upgraded from Next.js 14.2.35 (26 known advisories, 3 of them critical remote-code-execution) to **15.5.29** on 2026-12-02, keeping
  React 18. `npm audit --omit=dev` now reports **0 vulnerabilities** (nested `postcss` is forced to a patched version through `overrides`). The
  development-only tools (Lighthouse, Playwright) still report advisories; they never ship to a server or a browser.
* Baseline security headers are sent on every response (`next.config.mjs`): no content-type sniffing, strict referrer policy, camera/microphone/location
  off, HSTS, and no framing by other sites (no exceptions; the `/design-system` pages and their embed were removed on 2026-12-05). There is deliberately **no Content-Security-Policy yet**: the component library
  injects styles at runtime, so a policy needs a nonce set-up and its own testing pass.
* Supabase's "leaked password" check needs the Pro plan; until then the 10-character minimum is the only password rule.
* `supabase/migrations/` builds on the schema that already existed; there is no baseline migration of that earlier schema, so a brand-new
  environment (staging, CI) cannot yet be created from the repository alone. Capture it with `supabase db dump --schema public` (needs the database
  password) and put it first.
* The linter's "security definer function executable" warnings are intentional: guests can reach the database only through those functions, each of
  which validates its own input and checks the caller's role.
* Searching dishes by name across a very large history is the slowest query (see the table); beyond a million orders, add a date range to the search.
