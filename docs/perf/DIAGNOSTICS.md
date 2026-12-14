# Restonu speed program: live diagnostics (S1, K0, D0, G0)

Captured 2026-12-14, 08:19 to 08:41 UTC (13:49 to 14:11 IST, a Monday afternoon), from one Windows PC on one home connection in India,
against the dummy-data Supabase project `kmqdezdtwlzwziajcpyg` (Postgres 17.6, region `ap-south-1`) and production `https://www.restonu.in`.
Everything below is raw measurement unless it is explicitly labelled **INFERENCE**. Raw data: `docs/perf/plans/*.json` (index at the end).

Writes made: exactly ONE test order placed on `e2e-live` through the anon `place_order` RPC and moved through four statuses by the kitchen
account (that is the only persisted write). Trigger costs were measured with `EXPLAIN ANALYZE` inside a `DO` block that always raises, so
nothing persisted (tenant `e2e-menu`). No schema change, nothing on `patel-fastfood` or `raju` (read-only EXPLAINs only), `e2e-scale` was NOT seeded.

Noise warning: another agent was building on this PC (CPU 35 to 40 % idle load, 2.9 GB free RAM). Every browser timing below is noisy
(the same page showed LCP 2.9, 4.9 and 6.5 s in three back-to-back cold runs). Server-side database numbers are not affected.

---

## S1. JWT signing and Auth config

**Verdict: asymmetric. Access tokens are ES256 with a `kid`, verifiable against the public JWKS. `getClaims()` can verify locally, so S2 is allowed.**

| Fact | Value (source: real sign-in as `kitchen@e2e-live.test`, decoded header + claim names only) |
|---|---|
| Staff access token header | `alg: ES256`, `typ: JWT`, `kid: 5cffdc60-c568-4b76-b871-2ac9f7bcb5a2` |
| Claim names | `iss, sub, aud, exp, iat, email, phone, app_metadata, user_metadata, role, aal, amr, session_id, is_anonymous` |
| Claim values that matter | `role=authenticated`, `aud=authenticated`, `aal=aal1`, `is_anonymous=false`, `iss=https://<ref>.supabase.co/auth/v1` |
| Lifetime (`exp - iat`) | 3600 s; token is 800 bytes |
| JWKS `/auth/v1/.well-known/jwks.json` | HTTP 200, `Cache-Control: public, max-age=600`; one key: `kty EC`, `crv P-256`, `alg ES256`, `use sig`, same `kid` as the token (confirmed present), no private part |
| Management API `GET /config/auth` | `jwt_exp: 3600`, `external_anonymous_users_enabled: false` (anonymous sign-ins OFF), `refresh_token_rotation_enabled: true`, `security_refresh_token_reuse_interval: 10`, `sessions_timebox/inactivity: 0`, `disable_signup: false`, `mailer_autoconfirm: false`, `hook_custom_access_token_enabled: false`, `rate_limit_token_refresh: 150`, `rate_limit_anonymous_users: 30` |
| `GET /config/auth/signing-keys` | **available.** Two keys: HS256 `previously_used` (legacy), ES256 `in_use` (EC P-256, same kid as the token). Both created 2026-02-08 |
| `GET /api-keys/legacy` | `enabled: true` (legacy anon/service_role JWTs still work) |

Public anon key (decoded header/claims only): `alg HS256`, no `kid`, claims `iss, ref, role, iat, exp`; `role=anon`, **no `sub`**, no `is_anonymous`,
lifetime 315,576,000 s (10 years). It is a legacy symmetric JWT.

Installed `@supabase/auth-js` 2.119.2 (`dist/main/GoTrueClient.js`): `getClaims(jwt, options)` exists. Behaviour read from source: rejects expired
tokens (`validateExp`, unless `allowExpired`), then takes the local path **only if** `alg` does not start with `HS`, a `kid` is present and WebCrypto exists;
otherwise it falls back to a network `getUser(token)`. The local path fetches `${url}/.well-known/jwks.json` and caches it in a **module-level**
`GLOBAL_JWKS[storageKey]` with `JWKS_TTL = 10 min`, shared by every client created in the same isolate, then `crypto.subtle.verify`. It cannot see revocation until `exp`.

Reference latency from this PC (not from Vercel; see `auth-call-latency.json`): `GET /auth/v1/user` (what middleware `getUser()` does) median 50 ms;
JWKS fetch median 41 ms; a guest RPC median 42 ms. Password sign-in took 0.9 to 1.4 s (password hashing).

**Why middleware must still check claims (reason, partly INFERENCE).** The anon key is a validly signed, long-lived token with `role=anon` and no `sub`.
It is HS256, so `getClaims()` would send it down the network `getUser()` path rather than the local one; but any future local verifier, a manual
`jose` check with the legacy secret, or a cookie that merely contains the anon key must not count as "signed in". So after `getClaims()` the middleware must require
`sub` present, `role === 'authenticated'`, `aud === 'authenticated'` and `is_anonymous !== true`. Anonymous sign-ins are off today, but the flag is one dashboard click away.

**What this changes in the plan.** S2 (middleware `getClaims`) is unblocked: keys are asymmetric. Keep the plan's strict checks and the `getUser()` fallback on JWKS error.
The saving per staff navigation is one Auth round trip: about 50 ms measured from this PC; from a Vercel `iad1` function to `ap-south-1` it is larger (**INFERENCE**, ~200 ms+, to be measured after G1).
Side finding: Auth `site_url` is still `https://restaurant-management-ecru.vercel.app` (the old alias that no longer exists), which affects invite/reset email links (docs/04 section 8 item 2).

---

## K0. Realtime

**Verdict: `orders` IS published (so is `waiter_calls` and `order_items`). `orders` has REPLICA IDENTITY FULL, so `old` is the complete old row, not PK-only. Anon has no SELECT on `orders`/`waiter_calls`. Events work for a staff session, BUT in the one capture the first two changes after `SUBSCRIBED` were not delivered; see the "ready" finding.**

SQL results (`realtime-publication.json`):
- `pg_publication_tables` for `supabase_realtime`: `public.order_items`, `public.orders`, `public.waiter_calls` (insert/update/delete/truncate; not `menu_items`, `restaurants`, `tables`).
- `relreplident`: `orders = f` (FULL), `order_items = d`, `waiter_calls = d` (default: PK only), `menu_items = d`.
- `has_table_privilege`: `anon` select on `orders` = false and on `waiter_calls` = false; `authenticated` = true on both. RLS: `orders_select` and `waiter_calls_select` use `app.is_member(restaurant_id)`; `orders_update` also needs module `kitchen`.
- `wal_level = logical`; Realtime uses the polling slot `supabase_realtime_replication_slot_*` (plugin `wal2json`, active, ~58 KB retained) plus a `pgoutput` slot for Broadcast messages.
- Realtime server limits (Management API `config/realtime`): `max_concurrent_users 200`, `max_events_per_second 100`, `max_bytes_per_second 100000`, `max_channels_per_client 100`, `max_joins_per_second 100`, `max_payload_size_in_kb 256`. These are the Free-plan defaults (**INFERENCE** about the plan). Health endpoint says the Realtime node is in `ap-southeast-1` (Singapore) while the database is in Mumbai.

Captured live payloads (supabase-js 2.119.2 in Node, staff session `kitchen@e2e-live.test`, channel exactly as `kitchen.ts` builds it, plus an `order_items` listener; `realtime-payload.json`):

| Event | Top-level keys | `new` | `old` | Size |
|---|---|---|---|---|
| `orders` UPDATE (status change, 3 captured) | `schema, table, commit_timestamp, eventType, new, old, errors` | **25 keys**: `id, restaurant_id, customer_name, customer_mobile, status, total_amount, created_at, payment_status, payment_method, table_id, order_number, subtotal, discount_amount, tax_amount, tax_rate_bps, promo_code, instructions, accepted_at, closed_at, on_hold, prep_checked (array), idempotency_key, guest_key, updated_at, offer_snapshot (object)` | **the same 25 keys** (FULL identity) | `new` about 770 to 805 bytes, `old` the same |
| changed columns | preparing/ready: `status, updated_at`; completed: `status, closed_at, updated_at` | | | |
| `orders` INSERT, `order_items` INSERT, `waiter_calls` * | **not captured** (INSERT never arrived; no waiter call was made, to stay within the one-order rule) | | | |

`commit_timestamp` is an ISO string with ms precision (e.g. `2026-12-14T08:21:58.424Z`). Note `new` carries `customer_mobile`, `customer_name` and `guest_key` to every staff subscriber (allowed by RLS, but it is PII in the payload).

Latency measured (one machine; commit clock vs this PC clock skew unknown, so these use this PC's clock only): UPDATE API call returned, then event arrived after **217, 396 and 429 ms** (from the call start: 718, 566, 602 ms). The kitchen then waits its 250 ms debounce and a `kitchen_snapshot` RPC (first 957 ms, then 140 and 85 ms from this PC). Subscribe took 1.7 s the first time and 0.4 s later (warm).

**Finding that matters ("subscribed" is not "ready").** In the first run, the order INSERT (about 3 s after `SUBSCRIBED`) and the first status UPDATE (about 6 s after) produced NO event; only the three updates from about 15 s on arrived.
Follow-up read-only probes (`realtime-subscription-probe*.json`, no writes): the subscription row appears in `realtime.subscription` immediately with `claims_role = authenticated`, so role/claims are right; but the server's own
system message `Subscribed to PostgreSQL` arrived **350 ms after** `SUBSCRIBED` on a warm tenant and **2.4 s after** on a cooler tenant (probe at 08:39). **INFERENCE (not proven):** changes committed before that system message are not delivered, and the window can be several seconds on a cold tenant; the first-run loss is consistent with that but I could not repeat the write side without placing a second order (not allowed in this pass).
Consequence for the app today: `kitchen.ts` runs `soon()` on `SUBSCRIBED`, which can land before the server is ready, so a change in that window is only caught by the 20 s poll (healthy) or the next event.

Other facts: `pg_stat_statements` shows Realtime's own query (`supabase_admin`, `wal->>type ... apply_rls`) at 38,104 calls, mean 12.2 ms, total 466 s since the stats reset on 2026-11-28, i.e. roughly 12 ms of database CPU per evaluated change. `order_items` is published but `kitchen.ts` never subscribes to it (**INFERENCE**: those changes are decoded for nobody; candidate to unpublish, measure first).

**What this changes in the plan.** (1) K2 (incremental kitchen) can use `postgres_changes` on `orders` with a `new` row that is the full row (25 columns, ~0.8 KB), and `old` is also full for `orders` (the research note "old is PK-only by default" is wrong for this table; true for `waiter_calls` and `order_items`). Incremental patching from `new` is therefore possible without a re-read, but the row has no `lines` (order_items) and no table number, only `table_id`: an INSERT still needs one lookup of lines. (2) K2 must treat the system message "Subscribed to PostgreSQL" (not `SUBSCRIBED`) as the "ready, now refetch" signal, and keep the poll. (3) Re-verify INSERT delivery with one more test order once the caller allows it; until then do not rely on INSERT events.

---

## D0. Database

### 1. Size and tenants (`db-inventory.json`)
Database 85 MB total (disk 8 GB gp3, 3000 IOPS, 0.41 GB used). Hot tables: `audit_log` 115,394 rows, 51 MB (the largest by far, all test churn); `order_items` 5,307 rows, 10 MB;
`orders` 2,421 rows, 5.3 MB; `content_translations` 400 rows, 0.9 MB; `menu_items` 84; `categories` 31; `restaurants` 16; `tables` 100; `restaurant_users` 49; `invoices` 2; `offers` 16; `platform_accounts` 16; `platform_staff` 2; `platform_leads` 0.
Tenants by orders: `e2e-race` 1,866 (all `pending`), `e2e-orders` 294, `patel-fastfood` 116, `e2e-books` 90, others under 25; `raju` has 0 orders, 25 dishes, 7 categories, 174 translation rows, 5 tables (numbers 0 to 4), plan `free`, kitchen module disabled.
**`e2e-scale` does NOT exist** (its id is in `.env.local` but no such restaurant row; the 100k-order tenant was torn down). A new tenant `e2e-perf` (25 dishes, 177 translations, 47 orders) appeared during the run, created by another agent; I did not touch it.

### 2. Postgres, extensions, pg_stat_statements
Postgres 17.6 on aarch64. Settings: `shared_buffers 224MB`, `work_mem 2184kB`, `effective_cache_size 384MB`, `max_connections 60`, `random_page_cost 1.1`, `jit off`, `track_functions none` (cannot be changed by our role, so per-function call counts are not available).
Compute: no add-on selected, `max_connections 60` matches the Micro tier (2 shared vCPU, 1 GB). The organisation's billing plan is NOT readable (HTTP 403, `organizations_read` permission missing): **unknown**. Pooler is Supavisor transaction mode on port 6543.
Installed: `pg_stat_statements 1.11`, `pg_trgm`, `pgcrypto`, `uuid-ossp`, `supabase_vault`, `plpgsql`. `auto_explain` is in `shared_preload_libraries` but its output goes to logs (the Management API logs endpoint is removed, HTTP 410), so it is not usable here. Stats window starts 2026-11-28 16:53 UTC and is dominated by test churn (race/e2e/scale tests), NOT production traffic.

By RPC, from `pg_stat_statements` (`pg-stat-statements.json`, `byRpc`; mean ms per call, DB side only):

| RPC (role) | calls | mean ms | max ms | note |
|---|---|---|---|---|
| `place_order` (anon) | 108,589 | **35.1** | 2,929 | 16.4 M buffer hits (151 per call); 3.8 M ms total, 70 % of ALL database time. Includes rejected/duplicate calls from race tests |
| `admin_orders` (auth) | 829 | 31.4 | 1,287 | |
| `kitchen_snapshot` (auth) | 718 | 26.4 | 469 | 480 buffer hits per call |
| `admin_overview` (auth) | 409 | 32.6 | 710 | |
| `guest_menu` (anon) | 723 | 10.1 | 176 | |
| `guest_entry` (anon) | 1,626 | 5.4 | 312 | |
| `guest_offers` (anon) | 674 | 6.2 | 219 | |
| `guest_orders` (anon) | 586 | 5.3 | 1,078 | |
| `call_waiter` (anon) | 187 | 6.0 | 192 | |
| `operator_set_plan` (service) | 148 | **485** | 4,749 | slow: updates `restaurants` (see trigger finding) |
| `platform_set_plan` / `platform_set_status` | 43 / 64 | 358 / 168 | 1,194 / 1,281 | same cause |
| UPDATE `restaurants` SET `tax_rate_bps` (REST) | 1,399 | **157** | 5,125 | same cause |
| SELECT `content_translations` (REST, auth) | 598 | 47.6 | 423 | the `loadStates` paging (RLS per row) |

### 3. Indexes and constraints (`db-schema-facts.json`)
**`restaurants.slug` IS uniquely indexed** (`restaurants_slug_key`, UNIQUE (slug), single column, 157 index scans). **`tables(restaurant_id, table_number)` IS unique** (`tables_restaurant_id_table_number_key`, 3,286 scans). Preflight: **no duplicate slugs, no duplicate (restaurant, table) pairs.**
Other hot-path indexes exist: `orders (restaurant_id, created_at desc)`, partial `orders_active_idx` on non-closed orders, `orders (restaurant_id, order_number)` unique, partial unique idempotency key, `guest_key` partial, trigram GIN on name/mobile, `order_items (order_id)`, `order_items` trigram on name, `menu_items (restaurant_id, category_id, sort_order)`, `content_translations` PK `(entity, entity_id, field, locale)` plus `restaurant_id`, `waiter_calls` open partial. All are being used (scan counts in the JSON). `restaurants` shows 947,890 sequential scans vs 7,552 index scans: the table has 16 rows (one page), so the planner chooses a seq scan; per-scan cost is microseconds (not a hotspot).

### 4. Policies and function bodies
All 20 public tables have RLS enabled; none uses FORCE. Select policies on `orders, order_items, menu_items, categories, tables, offers, restaurants, restaurant_modules, waiter_calls` call `app.is_member(restaurant_id)` bare (not wrapped in `(select ...)`), writes add `app.is_manager(...) and app.module_enabled(...)`; `content_translations_select` uses `app.is_manager`. `restaurant_users_select` already uses `(select auth.uid())`.
`app.is_member -> app.has_role` are `STABLE SECURITY DEFINER` SQL functions (so not inlinable). Bodies of all requested functions plus triggers' functions and `require_*`, `i18n`, `options_with_links` are in `docs/perf/plans/function-defs.sql` (22 functions).

### 5. Triggers (`db-schema-facts.json`, `trigger-cost.json`)
- `orders`: only `orders_guard` (BEFORE UPDATE). **No audit trigger on orders, none on order_items; INSERT of an order fires no trigger.**
- `menu_items`: `audit` (audit_row, AFTER I/U/D), `drop_translations` (AFTER DELETE), `links_guard` (BEFORE I/U of options), `lock_restaurant`, `queue_translations` (BEFORE I/U of name, description, translations), `touch`.
- `categories` and `offers`: the same set minus links_guard. `tables`: audit, lock_restaurant, touch. `restaurants`: audit, `restaurants_guard`, `seed_modules`, `seed_platform_account`. `restaurant_users`: audit, lock_restaurant, touch. `waiter_calls`: lock_restaurant.

Measured per-trigger cost (EXPLAIN ANALYZE of a single-row UPDATE in a rolled-back block, e2e-menu, runs 2 and 3 = warm; first run is cold):

| Statement | Execution | Triggers (ms) |
|---|---|---|
| `orders` status change (kitchen) | **3.6 to 5.3 ms** (22 ms cold) | `orders_guard` 1.4 |
| `menu_items` toggle `is_available` or change `price` | 5.1 to 7.0 ms | audit 3.0 to 4.9, lock 0.2 to 0.3, touch 0.1 |
| `menu_items` change `name` (queues translations) | 12.8 to 17.9 ms (55.7 cold) | audit 1.5 to 5.1, **queue_translations 9.5**, lock 0.2 |
| `categories` change `name` | 7.8 to 8.1 ms | audit 2.9, queue_translations 4.2 to 4.5 |
| **`restaurants` UPDATE (any settings save)** | **60 to 62 ms warm, 547 ms cold** | **`restaurants_guard` 56 warm, 538 cold**, audit 3.4 to 3.6 |

**Real hotspot: `app.restaurants_guard()` runs `select 1 from pg_catalog.pg_timezone_names where name = new.timezone` on every UPDATE of `restaurants`, even when the timezone did not change.** `pg_timezone_names` is a view over the tz database files; the same view scanned by PostgREST's schema cache is `SELECT name FROM pg_timezone_names` at 639 ms mean. This explains the 157 to 485 ms RPCs above. It affects settings saves, plan changes and operator actions, not guests or the kitchen.

### 6. EXPLAIN as the real role (`explain-rpc.json`, `explain-inner.json`, `explain-guest-menu-inner.json`)
Method: `set local role authenticated|anon; set_config('request.jwt.claims', ...)`, `explain (analyze, buffers, format json) select fn(...)`, one API call per run (run 1 = coldest). Times are database execution only, medians of runs 2 to 3 unless a cold value is shown.

| Call | Tenant (rows) | Cold / warm ms | Buffers hit/read |
|---|---|---|---|
| `kitchen_snapshot` | e2e-live (17 active + 1 closed) | 10.2 / 10.0 | 2,034 / 0 |
| | patel-fastfood (116 closed) | 27.1 / 19.7 | 2,637 / 0 |
| | e2e-orders (147 active + 147 closed) | 68.5 / 57.5 | 4,416 / 0 |
| | e2e-race (1,866 active) | 641 / 281 | 18,977 / 0 |
| `admin_orders` default | e2e-race / e2e-orders | 63 / 15.7 ; 14.1 / 13.4 | 2,292 ; 2,247 |
| `admin_orders` q=paneer | e2e-race / e2e-orders | 52 / 10.3 ; 18.7 / 19.4 | 1,929 ; 2,370 |
| `admin_orders` q=name | e2e-race | 11.1 / 9.9 | 1,861 |
| `admin_overview` | e2e-race / e2e-orders | 25.5 / 11.1 ; 14.5 / 9.3 | 2,333 ; 2,248 |
| `guest_menu` (anon) | raju (25 dishes) / patel (8) / e2e-live (5) | 7.9 / 8.1 ; 5.7 / 5.8 ; 5.3 / 5.2 | 1,344 ; 1,332 ; 1,329 |
| `guest_offers` (anon) | raju / patel | 3.4 / 3.6 ; 3.0 / 2.7 | 862 ; 785 |
| `guest_entry` (anon) raju table 2 | | 5.8 / 2.6 | 548 |

Top-level plans are a single `Result` node (statements inside functions are hidden), so I ran the inner queries by hand (as `postgres`, the definer, i.e. what the function body sees):

- `kitchen_snapshot` is dominated by the per-order call `app.order_json(o.id)` (an N+1: a SECURITY DEFINER SQL function that cannot be inlined, each doing a PK lookup of the order, a join to `tables` and an `order_items` subquery). 200 newest orders: scan only 0.25 ms; with `order_json` 29.4 ms (e2e-race), 22 to 38 ms (e2e-orders), 15.1 ms (patel); a **set-based rewrite (joined/lateral, no per-order function) 16.1, 13.2 to 16.0 and 7.2 ms**. So D1 saves about 45 to 50 % of the inner cost (roughly 7 to 15 ms per 200 orders), not an order of magnitude; the rest is building the JSON itself. Per-order cost end to end is about 0.15 to 0.19 ms; a realistic board of ~30 active + 200 closed is about 40 ms.
- Authenticated RPC fixed cost: `require_member + require_module` alone = 2.2 ms and 491 buffer hits per call.
- `guest_menu` for raju (8.1 ms): per-dish JSON build 4.3 ms, of which `app.options_with_links` 2.25 ms and `app.i18n` x2 2.4 ms (called per dish even when options/translations are empty); plain scan 0.2 ms.
- `guest_offers` 3.4 ms: 862 buffer hits for a handful of rows (`app.module_enabled` and the `restaurants` join per call).

**RLS per-row cost IS visible, on direct table reads (not in the definer RPCs):**

| Direct query | as `postgres` (no RLS) | as `authenticated` | per row |
|---|---|---|---|
| `count(*) orders` e2e-race, 1,866 rows | 0.49 ms | **222 ms** (4,018 buffers) | ~0.119 ms |
| `count(*) order_items` e2e-race, 4,515 rows | 0.97 ms | **529 ms** (9,332 buffers) | ~0.117 ms |
| raju `content_translations` (what `loadStates` pages), 174 rows | 0.17 ms | **22 to 27 ms** (630 buffers) | ~0.13 to 0.15 ms |
| raju `menu_items select *`, 25 rows | 0.20 ms | 4.5 to 5.1 ms (327 buffers) | ~0.18 ms |
| `restaurants` by slug (staff boot) | | 1.2 to 1.9 ms | |
| `restaurant_modules` for raju (staff boot) | | 2.5 ms | |
| `restaurant_users` own rows | | 0.08 ms | (uses `(select auth.uid())`) |

So any screen that reads whole tables under RLS pays ~0.12 to 0.18 ms per row; the SECURITY DEFINER RPCs pay the membership check once. `loadStates` for raju is 174 rows in one page (the code pages by 1,000), about 25 ms of database time plus the round trip.

### 7. Response payload sizes (`payload-sizes.json`, uncompressed ::text)
`kitchen_snapshot`: 691 to 1,038 bytes per order (mean ~880): e2e-live 15.9 KB (18 orders), e2e-menu 14.5 KB (21), e2e-orders **260 KB (294)**, e2e-race 1.77 MB (1,866); a real board of ~30 active + 200 closed would be about 200 KB per refresh, fetched after every Realtime event and every 20 s.
`guest_menu`: raju 24,677 bytes (25 dishes, about 990 bytes per dish), 5-dish tenants 2.1 to 2.9 KB. `guest_offers` 2 to 534 bytes (raju 375). Compression on the wire was not measured.

### Supabase plan facts readable through the Management API
Region `ap-south-1`, status ACTIVE_HEALTHY, Postgres 17.6.1.063 (a 17.12 upgrade is available), no compute add-on, disk 8 GB gp3, Realtime limits as above, PostgREST `max_rows 1000`, pool mode transaction. **Billing plan, compute size name, egress/quota usage: unknown (not exposed to this token).**

**What this changes in the plan.**
- **D2 (slug / tables unique indexes) is NOT needed: both already exist, no duplicates.** Drop D2 and the doc claim "no migration index for `restaurants.slug`/`tables`".
- **D1 (set-based `order_json`) is real but modest**: ~45 to 50 % of the inner JSON cost, about 7 to 15 ms per 200 orders and more on larger boards. Do it together with K1/K2 (the bigger win is not re-sending ~200 KB per event), not as a stand-alone priority.
- **New high-value DB fix (D3-D7 bucket): `restaurants_guard` timezone check** (60 to 540 ms per restaurant update down to under 1 ms by validating only when `timezone` changed). Far above the stop rule, low frequency.
- Trigger overhead on the hot paths is NOT significant: kitchen status change 3.6 to 5 ms total (guard 1.4), menu toggles 5 to 7 ms. Menu name edits (12 to 18 ms) are borderline vs the stop rule; leave unless S10 measures them.
- RLS per-row cost is real on direct table reads (S10 admin data layer, `loadStates`, staff boot reads): prefer definer RPCs for bulk reads or wrap the policy in `(select app.is_member(restaurant_id))`; the research note says wrapping a STABLE helper is "refuted/unconfirmed", so test it on `e2e-race` before adopting.
- Guest hot RPCs are cheap in the database (guest_entry 2.6 ms, guest_offers 3.4 ms, guest_menu 5 to 8 ms): the guest path is bound by network round trips and JS, not SQL.
- `place_order` is the heaviest statement overall (35 ms mean); it was not EXPLAINed here (it writes). Worth its own measurement in a rolled-back block before touching it.

---

## G0. Production (`https://www.restonu.in`)

Method: `curl` 8.21 (Windows, Schannel, HTTP/1.1, `--compressed`), 5 samples per URL back to back; Playwright Chromium 159 with Pixel 7 emulation, no throttling, fresh context per run (cold cache), 3 runs plus one same-context reload. Only GET/HEAD/OPTIONS plus the app's own anon RPC POSTs. **Single machine, single connection, other agent building at the same time: use for shape and ordering, not as a baseline.**

### Region and TTFB (`prod-timing-headers.json`)
`x-vercel-id` = `bom1::iad1::...` for every dynamic route: **edge in Mumbai, function in `iad1` (US East)**. Static pages are served from the Mumbai edge cache (`bom1::<id>`, no function part), `x-vercel-cache: HIT`.

| URL | TTFB ms (5 samples) | median | total ms median | response |
|---|---|---|---|---|
| `/r/raju?menu=v2&table=5` (no redirect follow) | 485/438/423/341/334 | 423 | 626 | 200, 16.6 KB br, `private, no-cache, no-store, max-age=0, must-revalidate`, `x-vercel-cache: MISS`, **no HTTP redirect** |
| same, `-L` | 356/360/363/425/595 | 363 | 606 | identical (the "redirect" is client side) |
| `/r/raju/menu` | 365/334/515/423/456 | 423 | 457 | 200, 16.7 KB br, same headers, MISS, `x-matched-path: /r/[slug]/menu` |
| `/r/raju/menu` with `RSC: 1` | 544/343/314/355/427 | 355 | 355 | 3.8 KB br, MISS |
| `/admin/login` | 452/83/96/115/100 | 100 | 101 | 200, 19 KB br, `public, max-age=0, must-revalidate`, **HIT** |
| `/` | 216/149/135/217/262 | 216 | 219 | 200, 33.6 KB br, `public, max-age=0, must-revalidate`, HIT |

(The very first request of the session had TTFB 1.5 s: a cold function.) The document `Link` header preloads two Roboto Flex files; the HTML head also preloads `/fonts/material-symbols-rounded.woff2` (78 KB, all routes) and the `webpack` chunk.

**Important: the lead's test URL uses `table=5`, but `raju` has only tables 0 to 4.** The page then shows the error screen "Check the link for typing mistakes" and never loads the menu (`prod-guest-load-table5-error-page.json`). I measured the real flow with `table=2` (`prod-guest-load-table2.json`).

### Real guest flow, cold, request order (table=2, run 3, times in ms from navigation start)
1. document 0 (TTFB 475 in this run) then at about 700 ms **22 scripts + 4 stylesheets + the icon font all fire at once** (the page ends with 25 scripts, 562,549 bytes transferred as brotli, and 5 stylesheets, 23.8 KB).
2. `POST rpc/guest_entry` #1 at 2,151 (the entry page has to hydrate first; 1,146 to 1,447 in the quiet run 1).
3. `GET /r/raju/menu?_rsc=` at 3,177 (client-side `router.replace`), then 3 more scripts + 1 CSS (menu chunk) at 3,567 to 3,812.
4. `POST rpc/guest_entry` #2 at 4,011 (**the same RPC is called twice per visit**), then `POST guest_menu` and `POST guest_offers` in parallel at 4,055.
5. Images start at 4,052 (logo 40.9 KB) and 4,551 (six dish photos at the same instant): pav-bhaji 146 KB, khaman-dhokla 168 KB, paneer-tikka 195 KB, masala-dosa 170 KB, veg-thali 163 KB, gulab-jamun 135 KB: **977 KB of images for the first screen**, full-size webp, served with `Cache-Control: private, no-cache` and `CF-Cache-Status: DYNAMIC` (not CDN-cached; every repeat view is a conditional request, 304 in 127 ms from here).
6. Total requests per visit: 49 (45 GET, 4 POST).

Quiet run 1: TTFB 102, FCP 440, LCP 2,880, load 776. Noisy runs 2 and 3: FCP 1,432 and 1,116, LCP 4,868 and 6,532. CLS about 0.0003. Long tasks 3 to 4 per run (343 to 673 ms in total).
**LCP element: first FCP paint is the text "Opening the menu..."; then `brand-loader-steam` (a base64 PNG, 22,950 px^2) at 2,164; the final LCP is an `IMG`, the first dish photo** (paneer-tikka or masala-dosa, 29,530 px^2), i.e. the 135 to 195 KB original image. Repeat view (same context, reload): FCP 448, requests 46, LCP again a dish photo at 984 ms.

### Fonts
- Fetched **before first contentful paint**: `b1eca4024ffe9f1f-s.p.woff2` (26 KB) and `d12d5252b9fba2de-s.p.woff2` (85 KB), both Roboto Flex preloads from the `Link` header, plus `/fonts/material-symbols-rounded.woff2` (78.6 KB): about **190 KB of fonts before FCP**.
- After FCP: `/fonts/material-symbols-rounded-light.woff2` (13.2 KB, at about 4.0 s, only once the menu renders), Roboto Flex subsets 59 KB and 33 KB, and on the entry page `autonym-hi` (2.9 KB) and `autonym-gu` (2.0 KB).
- **The menu page really uses both icon faces**: 16 icon elements use Rounded Light (weight 300) and 3 use full Rounded (weight 400): `sell` and `chevron_right` on the offers pill and `close`. So "v2 needs only the thin face" is NOT proven (the plan's G2 condition fails as stated).
- Cache headers: `/fonts/*.woff2` all `public, max-age=0, must-revalidate` (Vercel `HIT` but the browser revalidates every visit: 300-byte conditional responses in the repeat view). `_next/static` chunks and fonts are immutable (transfer 0 on reload).
- Dish and logo images: `Cache-Control: private, no-cache`, ETag present, `Access-Control-Allow-Origin: *`.

### CORS preflight to Supabase
`OPTIONS /rest/v1/rpc/guest_menu` with Origin `https://www.restonu.in`, request headers `apikey,authorization,content-type,x-client-info,prefer`: HTTP 200, **`access-control-max-age: 3600`** (1 hour), `allow-origin: *`, served by Cloudflare (BOM). Three samples: 274, 183 and 372 ms total from this PC (TLS included). The browser caches a preflight per URL, so each of `guest_entry`, `guest_menu`, `guest_offers`, `place_order` pays its own preflight once an hour per device; in the waterfall above `guest_menu` and `guest_offers` were not delayed beyond the POST (parallel requests).

**What this changes in the plan.**
- G1 (`regions: ["bom1"]`) is justified by measurement: function is in `iad1` while Supabase and the edge are in Mumbai; dynamic TTFB ~420 ms vs ~100 ms for edge-cached static pages. **INFERENCE:** most of the 300 ms gap is the Mumbai to US-East hop; verify after G1 (the dynamic `/r/*` routes make no server-side Supabase call, so the gain should be the hop only).
- G2: font cache headers (`/fonts/*` immutable) and preconnect are confirmed needs; the thin-face-only preload is NOT supported because the menu page uses 3 weight-400 icons. Options inside the design freeze: keep both faces but stop preloading the 78 KB face on the entry/loader path, or subset the 400 face to those 3 glyphs (later decision; not part of G0).
- G3 (thumbnails) is the biggest single payload lever: 977 KB of originals for the first screen and `private, no-cache`. Add a cache header on upload too (storage `cacheControl`), independent of thumbnails.
- G5 (server-rendered menu, no hop) is supported: 2 `guest_entry` calls, 1 client-side route change, 22 scripts then 3 more, then the menu RPCs, then the images, all serial. The HTTP "redirect" does not exist; the hop is client side.
- Preflight max-age is already 3,600 s: nothing to fix there (a plan item "preflight max-age" can be closed).

---

## Not measured / open
- INSERT and `waiter_calls` Realtime payloads (needs a second test order and a waiter call; I stayed within the "one order" rule). The delivery gap after `SUBSCRIBED` is observed once (writes) and probed twice (read only); cause is inferred, not proven.
- `place_order` EXPLAIN (it writes), real-load concurrency, wire (compressed) sizes of RPC responses, Supabase billing plan/compute name/quotas, Vercel Data Cache behaviour on Hobby, any phone/throttled profile, Vercel function cold-start distribution.
- Browser timings are from a loaded PC; do not quote them as the baseline (use the harness M-track for that).

## File index (`docs/perf/plans/`)
`jwt-and-auth.json`, `auth-call-latency.json`, `realtime-publication.json`, `realtime-payload.json`, `realtime-subscription-probe.json`, `realtime-subscription-probe2.json`, `db-inventory.json`, `pg-stat-statements.json`, `db-schema-facts.json`, `function-defs.sql`, `explain-rpc.json`, `explain-inner.json`, `explain-guest-menu-inner.json`, `payload-sizes.json`, `trigger-cost.json`, `supabase-project-facts.json`, `prod-timing-headers.json`, `prod-guest-load-table2.json`, `prod-guest-load-table5-error-page.json`, `prod-guest-icon-fonts.json`.
