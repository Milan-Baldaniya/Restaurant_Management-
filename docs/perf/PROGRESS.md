# Restonu speed program: PROGRESS (read this first when resuming)

Plan file (approved 2026-12-14): `C:\Users\MILAN\.claude\plans\pasted-content-id-84cd-i-want-sorted-quokka.md` (full design, section numbers below refer to it).
Baseline commit: tag `perf-baseline` = `d43f3c0` ("Force V2 rollout through guest QR links"). Visual baseline: `docs/perf/visual/`. Baseline numbers: `docs/perf/BASELINE.json` (once captured).

## 1. Original requirement (the rewritten prompt, verbatim intent)

**Goal.** Make Restonu measurably fast and smooth for a Galaxy-A15-class Android on Slow 4G in India: guest QR menu first, then staff admin/kitchen/platform, then the database. "Fast" means numbers that can be reproduced, not an opinion. **Design is frozen: no page may look different** (home page `/` is measure-only; its 6.5 MB hero PNG is a finding only).

**Evidence rules.** (1) Start from raw material: fresh traces, HAR, `EXPLAIN (ANALYZE, BUFFERS)` as role `authenticated`, `pg_stat_statements`, the real JWT header, captured Realtime payloads, bundle treemaps, framework source, real-phone traces. Trust no number in `docs/` that has not been re-measured. (2) Harness and visual baseline first; tag the baseline commit. A change counts as faster only if its new median lies outside the old min..max, otherwise report "no measurable gain". (3) Every method cites a primary source or source code; effect sizes are HYPOTHESIS until measured; if research contradicts the plan, say so and change the plan. (4) Stop rule: skip any fix whose measured share is under ~10 ms or ~20 KB.

**Method.** Critical path first (server-render + cache the menu, remove the redirect hop, `bom1`, thumbnails in server HTML), then JS weight, staff boot/auth, kitchen incrementality, then the database by measured cost. Every behaviour change is behind a flag (default OFF) or one revertible commit. Nothing may weaken tenant isolation, the QR-token check, server-side order pricing, or printed QR URLs.

**Independent proof.** Baseline + after JSON in `docs/perf/results/`, pixel-diff report, budgets that fail the build, Lighthouse CI config, Speed Insights mounted, a real-device protocol and the owner's two phone sessions, saved EXPLAIN plans, DB/tenancy/security tests. A context-free agent must reproduce the numbers.

**Process.** Plan first; keep this file updated after every step. Read the repo before editing. Targeted tests only. Push each verified step to `main` behind a flag. No shortcuts, no half-done items; nothing is "done" without a verification result. End with a completion report.

## 2. Owner decisions (2026-12-14)
- Vercel plan: **Hobby** (one function region; `bom1` is enough). No Instant Rollback: rollback = flag flip or `git revert` + push.
- Ship: **push to `main` behind flags**. Remote must be `origin` = `https://github.com/Milan-Baldaniya/Restaurant_Management-.git` (verified 2026-12-14). Never the old Raghunandan repo.
- **Design freeze on every page.** `/` is measure-only. Only visible difference allowed: the guest loading splash shows for less time or not at all once the menu is server-rendered.
- Real phone: yes, two sessions (baseline, final).

## 3. Working agreements (deviations from the plan are logged here)
- **Shared working tree, disjoint file ownership, single committer (me).** The plan said git worktrees; with 15.7 GB RAM and a large `node_modules` that is too heavy, so agents edit disjoint files in the one tree, never run git commit/push, and I review each diff and commit per ID. Each agent builds into its own `NEXT_DIST_DIR=.next-<id>` and serves on its own `PW_PORT`; at most two builds at once.
- **Testing scope (owner memory D-25, newer than the plan):** per change = `tsc --noEmit`, eslint on touched files, touched unit tests, at most one or two touched e2e specs on `--project=mobile` and `--project=laptop` (tablet only when tablet-specific), `--workers=2`. Never the full suite. Say what was NOT run.
- Never print secrets. `SUPABASE_ACCESS_TOKEN` in `.env` is authorised for the dummy-data project `kmqdezdtwlzwziajcpyg` (read settings, run migrations). Back up (`supabase/backups/`, git-ignored) before destructive DB changes.
- RAM: free RAM was 2.0 GB at start; Chrome and Edge were closed (allowed by owner rule). Never close the Antigravity IDE or the other Claude Code chat/its node server.
- Commits end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. After each push: `gh api repos/Milan-Baldaniya/Restaurant_Management-/commits/<sha>/status`, then curl/Playwright smoke on https://www.restonu.in.
- Flags live in `src/lib/flags.ts` (created with the first flagged change), default OFF; flipping = a one-line commit.

## 4. Plan status (update after every ID)
Legend: TODO / DOING / DONE (verified) / BLOCKED. A DONE row must name its verification.

| ID | Item | Status | Verification / notes |
|---|---|---|---|
| M0 | Tag baseline + visual baseline | DOING | tag `perf-baseline` created locally; screenshots pending |
| M1-M3 | Harness `scripts/perf/*` (CDP throttling, web-vitals, N=5, median+MAD) | DOING | |
| M4 | Bundle analyzer + budget script fix + `budgets.json` | DOING | |
| M5 | `REAL-DEVICE.md` + owner phone session 1 | TODO | |
| R3 | Research pass 3 (LCP/images/fonts, Lighthouse/WPT/field, React render/INP) | DONE | `docs/perf/RESEARCH.md` (3 passes merged). LCP/image/cache/network angles verified; measurement, INP and React-render angles did NOT verify, so they are decided by source reading + measurement (see RESEARCH.md section C) |
| D0 | EXPLAIN / pg_stat_statements / indexes / policies | DONE (read-only pass, 2026-12-14) | `docs/perf/DIAGNOSTICS.md` section D0 + `docs/perf/plans/*`. `e2e-scale` does NOT exist (not seeded this pass), so no 100k-order plans yet. Slug and tables unique indexes already exist, so D2 is not needed. New finding: `restaurants_guard` timezone check costs 56 to 540 ms per restaurants UPDATE |
| S1 | JWT header + JWKS + signing keys + `jwt_exp` | DONE (2026-12-14) | ES256 + kid + JWKS, `jwt_exp` 3600, anonymous sign-ins off: S2 is allowed. See DIAGNOSTICS.md section S1 |
| K0 | realtime publication + live payload | DONE except INSERT / waiter_calls payloads (2026-12-14) | `orders` published, REPLICA IDENTITY FULL (`old` is the full row). First two changes after `SUBSCRIBED` were not delivered in the one capture; server "Subscribed to PostgreSQL" message lags `SUBSCRIBED` by 0.35 to 2.4 s. Needs one more test order to re-verify INSERT delivery (not allowed this pass) |
| G0 | prod headers, preflight max-age, first-paint fonts, Data Cache on Hobby | DONE except Data Cache on Hobby (2026-12-14) | function region `iad1` behind `bom1` edge; preflight max-age 3600; `/fonts/*` max-age=0; dish images `private, no-cache`; the plan's `table=5` URL is invalid for raju (tables 0 to 4). Browser timings noisy (shared PC) |
| G1 | `regions: ["bom1"]` | TODO | after G0 capture |
| G2 | preconnect, font cache headers, Intl memo | TODO | **thin-face-only preload DROPPED**: G0 shows the v2 menu uses both icon faces (16 icons thin, 3 icons full: `sell`, `chevron_right`, `close`) |
| G2b | candidate: guest-only subset of the FULL icon face (same glyph shapes, so no visual change; 78 KB down to the few glyphs the `/r/*` pages use) | TODO (candidate) | count glyphs used on every `/r/*` page first; stop rule is met (>20 KB); see `scripts/gen-icon-font.mjs` |
| S5 | delete unused deps | TODO | after M edits package.json |
| S2 | middleware `getClaims` | TODO | **allowed**: tokens are ES256 + kid in JWKS (S1). Keep strict claim checks (the public anon key is a legacy HS256 `role=anon`, no `sub`) |
| S3 | API route claims-only/fresh split, parallel awaits | TODO | |
| K3 | KDS memo + leaf clocks | TODO | |
| D2 | slug / tables unique indexes | DROPPED | D0: `restaurants.slug` is already uniquely indexed, `tables(restaurant_id, table_number)` is unique, no duplicates |
| X1 | mock extraction, lazy services facade, i18n split | TODO | single owner |
| G3 | thumbnails + backfill | TODO | |
| G4 | server data cache + revalidate hook | TODO | |
| G5 | server-rendered menu, no redirect hop | TODO | |
| G6 | guest JS diet | TODO | |
| S4 | staff boot collapse | TODO | |
| S6-S9 | bundle work, theme memo | TODO | |
| S10 | admin data layer | TODO | |
| D1 | set-based `orders_json` | DEFERRED by the stop rule | D0: `kitchen_snapshot` is ~0.15-0.19 ms/order; a set-based rewrite saves ~45-50% = ~7-15 ms per 200 orders (borderline). Revisit only after K1-K2 if the profile still shows it |
| K1-K2 | incremental kitchen | TODO | the real cost is bytes and render, not SQL: ~880 B/order, ~200 KB per refresh. Build `kitchen_snapshot(p_history)` + `kitchen_orders(ids)` + reducer. `orders` has REPLICA IDENTITY FULL (`old` = full row) and carries PII (`customer_mobile`), but the payload has no order lines and only `table_id`. **K0 risk:** first events after `SUBSCRIBED` were lost in one capture: use the server "Subscribed to PostgreSQL" message as the ready signal and keep the poll/reconcile. One more e2e test order is needed to re-verify INSERT delivery (e2e tenant only) |
| D3a | `restaurants_guard` runs `select … from pg_timezone_names` on every `restaurants` UPDATE (56 ms warm, ~540 ms cold): validate only when `timezone` changes | DONE (applied live 2026-12-14; committed locally, push pending) | median 59.26 ms [57.5-65.0] to 2.62 ms [2.4-3.7] (N=10, `docs/perf/plans/d3a-before-after.json`); `tests/db/restaurants-guard.test.mjs` 4/4 pass on old AND new function; rollback `supabase/rollbacks/20261214120000_restaurants_guard_timezone.down.sql`. Not re-measured: the ~540 ms cold case |
| D3-D7 | other trigger/RLS/index fixes | TODO | only above the stop rule. D0: hot-path triggers are cheap (kitchen status 3.6-5 ms, menu toggle 5-7 ms, name edit 12-18 ms borderline); RLS per-row cost 0.12-0.18 ms/row on DIRECT table reads by `authenticated` (e.g. `content_translations` for raju ~25 ms): candidate for `loadStates`/`listMenu` read shapes (S10) rather than policy rewrites |
| M6 | Speed Insights, vitals overlay, lhci CI | TODO | |
| P | final phone session, pixel-diff report, completion report, memory + AGENTS.md pointer | TODO | |

## 5. Decisions log
- 2026-12-14: Home page `/` is measure-only (owner: no design change on any page).
- 2026-12-14: Skeleton screens removed from the plan (design freeze); `loading.tsx` files reuse the existing brand loader.
- 2026-12-14: Shared tree + single committer instead of worktrees (see section 3).
- 2026-12-14 (diagnostics): D2 dropped (indexes exist); D1 deferred (stop rule); thin-icon-only preload dropped (both faces used); S2 allowed (asymmetric keys); D3a added (`restaurants_guard`); G2b candidate added (guest icon subset); guest DB RPCs are cheap (`guest_entry` 2.6 ms, `guest_offers` 3.4 ms, `guest_menu` 8 ms), so the guest path is bound by round trips and JS, as designed; `place_order` is 70% of recorded DB time (35 ms mean) but dominated by test churn and not EXPLAINed (writes).

## 6. Modified files
(none yet; docs/perf/PROGRESS.md created)

## 7. Issues and solutions
- **Harness URL bug (fixed by message to the M agent):** `/r/raju?menu=v2&table=5` is an error page, raju has tables 0-4. All raju URLs use `table=2`.
- **Conflicting evidence, verify with GET:** dish image `Cache-Control` was seen as `public, max-age=31536000` (GET, guest-design agent) and as `private, no-cache` (diagnostics agent, probably HEAD/other path). Check with a plain GET before G3 assumes images are already cacheable at the CDN.
- **Out-of-scope finding for the owner:** Supabase Auth `site_url` still points at the dead alias `restaurant-management-ecru.vercel.app` (DIAGNOSTICS.md S1). Password-reset and confirmation links may use it. NOT changed (not a performance item); report to the owner in the final report.
- **Not measured so far:** `place_order` EXPLAIN, wire (compressed) RPC sizes, Hobby Data Cache behaviour, any throttled/phone profile, Supabase billing plan/compute size (token gets 403 on organizations), INSERT and `waiter_calls` Realtime payloads.

## 8. Test and measurement results
(none yet)

## 9. Next action
Phase 0 in progress: harness (M), research pass 3 (R3), live diagnostics (D0/S1/K0/G0) running in parallel. When all three report: capture baseline numbers (`perf:run`), do the visual baseline, run the owner's phone session, then start Phase 1 (G1, G2, S5, S2, S3, K3, D2).
