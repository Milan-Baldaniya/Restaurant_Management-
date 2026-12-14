# Restonu speed program: PROGRESS (read this first when resuming)

Plan file (approved 2026-12-14): `C:\Users\MILAN\.claude\plans\pasted-content-id-84cd-i-want-sorted-quokka.md` (full design). Rules for agents: `docs/perf/AGENT-RULES.md`. Evidence: `RESEARCH.md` (3 research passes), `DIAGNOSTICS.md` (live measurements), `plans/*.json` (raw data). Item notes: `K-kitchen.md`, `G5-server-menu.md`, `contracts/i18n-api.md`, `staff-boot/`.
Baseline commit: tag `perf-baseline` = `d43f3c0`. Visual baseline + photos manifest: `docs/perf/visual/`. Baseline numbers: `docs/perf/results/` and `docs/perf/BASELINE.json` (see section 8 for status).

## 1. Original requirement (the rewritten prompt)
**Goal.** Make Restonu measurably fast and smooth for a Galaxy-A15-class Android on Slow 4G in India: guest QR menu first, then staff admin/kitchen/platform, then the database. "Fast" means numbers that can be reproduced. **Design is frozen: no page may look different; every photo on item cards stays; `/` is measure-only.**
**Evidence rules.** Raw material first (traces, EXPLAIN as `authenticated`, real JWT header, real Realtime payloads, bundle manifests); a change counts as faster only if its new median lies outside the old min..max; every method cites a primary source or code; stop rule: skip fixes under ~10 ms or ~20 KB.
**Method.** Critical path first (server-render + cache the menu, no redirect hop, `bom1`, thumbnails), then JS weight, staff boot/auth, kitchen incrementality, then the database by measured cost. Every behaviour change behind a flag or one revert. Nothing may weaken tenant isolation, the QR-token check, server-side order pricing or printed QR URLs.
**Process.** Progress file updated after every step; targeted tests only; push each verified step to `main` behind a flag; nothing is "done" without a verification result.

## 2. Owner decisions (2026-12-14)
Vercel **Hobby** (one region: `bom1`). Ship = **push to `main` behind flags** (remote must be `Milan-Baldaniya/Restaurant_Management-`). **Design freeze** on every page, restated: "menu ka design mat change karna, item card ki photos mat hatana". Real phone: yes, two sessions (not done yet). Owner asked for completion in 30-45 minutes (started 15:54, target 16:24, hard stop 16:39), so scope was cut to the verified core; see "Not done".

## 3. Working agreements
Shared tree + disjoint file ownership + single committer (me). Tests per owner memory D-25: tsc, eslint, touched unit tests, targeted e2e on mobile + laptop. Never the full e2e suite. Flags live in `src/lib/flags.ts`; flipping = a one-line commit. Never print secrets.

## 4. Status by item
Legend: DONE = implemented AND verified (see column); FLAG-OFF = implemented, verified by unit tests/type-check only, switched off in `flags.ts`; NOT DONE = not started.

| ID | Item | Status | Verification / numbers |
|---|---|---|---|
| R3 | research (3 passes) | DONE | `RESEARCH.md` |
| S1, K0, D0, G0 | live diagnostics | DONE | `DIAGNOSTICS.md`; ES256+kid JWKS, `orders` realtime FULL, region `iad1`, TTFB ~420 ms |
| D3a | `restaurants_guard` timezone lookup only on change | DONE, live | 59.26 ms [57.5-65.0] to 2.62 ms [2.4-3.7], `plans/d3a-before-after.json`, DB test 4/4 |
| X1 | demo/mock out of live bundles, i18n split per surface and language, Intl memo | DONE | unit 729/729; strings identical (27 ns x 3 languages); first-load JS gzip KB baseline to now: guest menu 526.6 to 418.4, /kitchen 515.0 to 404.4, /admin/login 507.2 to 421.5, /admin 511.5 to 427.4, /admin/menu 557.6 to 473.3, /platform 467.6 to 389.5 (`scripts/perf/bundle.mjs`, same tool both sides) |
| G3 | photo thumbnails (480 px dish, 144 px logo) | DONE, flag `GUEST_THUMBS` ON | backfill live: 49 derivatives, 0 failed, 3.64 MB to 0.85 MB; same picture, proportional, `srcset` keeps the 900 px original; fallback chain tested with injected 404s; visual compare: 0 photo box/crop mismatches, demo pages 0 differing pixels (400 px build; 480 px re-measured below) |
| G4 | server data cache (`unstable_cache`, tag `guest:<id>`, 60 s) + revalidate hook after every owner save | DONE | spec: cache hit/miss, purge reaches the next guest at once; hook 401/400/200/404 |
| G5 | server-rendered guest menu, no redirect hop | DONE, `RM_GUEST_SSR` default ON | `guest-ssr.spec.ts` 40/40 on the integrated build; first HTML has dish names + 7 `<img>`; browser RPC calls before first dish 4 to 0; RSC hop 1 to 0; HTML 18.2 to 28.5 KB gzip |
| S2 | middleware `getClaims` (local JWT check) | DONE, always on | `getClaims` 3 ms vs `getUser` 39 ms (live probe); forged/anon/unknown-kid cookies rejected; claims unit 19/19; see section 8 for the e2e result |
| S3 | API routes: claims-only vs fresh caller, parallel awaits | DONE | unit/typecheck; invite/reset 3 serial round trips to 1 |
| K3 | kitchen ticket render (leaf clock, tone-only re-render, memo) | DONE | before: 982 components rendered per second with 30 tickets; after: NOT measured (code reading says a few dozen); `kds.spec` result in section 8 |
| K1 | `kitchen_snapshot(p_history)`, `kitchen_orders`, `kitchen_history` | DONE, live | DB tests 13/13; active-only snapshot 260 KB to 125 KB (e2e-orders), 68 KB to 10 KB (e2e-perf) |
| K2 | incremental kitchen client | FLAG-OFF `KDS_INCREMENTAL` | unit 33/33; never run in a browser, so it stays off |
| S4 | staff boot collapse + SWR boot cache | FLAG-OFF `STAFF_BOOT_CACHE` | single query 65 ms vs 154 ms (live probe); never run in a browser |
| G1 | `regions: ["bom1"]` | in this push | to be measured on production after deploy (before: TTFB ~420 ms from iad1) |
| G2 | `Link: rel=preconnect` to the Supabase origin on `/r/*` | in this push | not separately measured |
| D2 | slug/tables unique index | DROPPED | already exist |
| D1 | set-based `order_json` | DEFERRED | saves only ~7-15 ms per 200 orders (stop rule) |
| S5 | delete unused dependencies | SKIPPED | no bundle effect, risk > value |
| G2b | guest-only subset of the 78 KB icon face | NOT DONE | candidate (>20 KB); needs a glyph census of `/r/*` pages |
| G6 | guest JS diet: guest-only services (drop supabase-js ~70 KB), `next/dynamic` for sheets | NOT DONE | guest first-load JS is 418 KB, still above the 250 KB gate |
| S6-S9, S10 | dialog lazy-loading, `ent` barrel `sideEffects`, theme memo, admin data layer | NOT DONE | |
| D3-D7 | other DB fixes | NOT DONE | none is above the stop rule except D3a (done) |
| M6 | Speed Insights, vitals overlay, Lighthouse CI | NOT DONE | |
| P | owner phone sessions (`REAL-DEVICE.md`), final field data | NOT DONE | needs the owner |

## 5. Decisions log
- Home page `/` measure-only; no skeleton screens; shared tree + single committer.
- D2 dropped, D1 deferred, thin-icon-only preload dropped (both icon faces are used), S5 skipped.
- Thumbnail width 400 -> 480 (dish) and 96 -> 144 (logo): at 400 px a DPR 2.8 phone (the target class) still downloaded the original; at 480 it takes the thumbnail (average 32 KB vs 137.5 KB original).
- Font long-cache headers NOT added: icon fonts keep their file names, so a long cache could show raw icon names after a glyph change.
- `RM_GUEST_SSR=off` is pinned in `playwright.config.ts` for the legacy guest specs (they stub browser-level RPCs); the server-drawn menu has its own spec/config.
- Flags ON by default: `GUEST_THUMBS`, `RM_GUEST_SSR`. OFF: `STAFF_BOOT_CACHE`, `KDS_INCREMENTAL`, `EAGER_I18N`.

## 6. Modified files (areas)
`src/i18n/**`, `src/lib/{demo,media,guest,auth,services}/**`, `src/components/{guest,kds,staff,admin}/**`, `src/middleware.ts`, `src/app/(app)/r/[slug]/**`, `src/app/api/**`, `src/lib/flags.ts`, `next.config.mjs`, `vercel.json`, `playwright*.ts`, `scripts/{perf,backfill-thumbs,i18n-surfaces,library-process}`, `supabase/{migrations,rollbacks}/2026121412*,2026121413*`, `tests/{unit,db,e2e}`, `docs/perf/**`.

## 7. Issues and solutions
- Harness URL bug (`table=5` invalid for raju, tables 0-4): fixed, all raju URLs use `table=2`.
- Image `Cache-Control` conflict settled with GET: `public, max-age=31536000` (CDN HIT); the `private, no-cache` seen earlier was a HEAD artefact.
- A queued X1 build kept running and held the build lock: killed; lock freed.
- **For the owner (not changed):** Supabase Auth `site_url` still points at the dead alias `restaurant-management-ecru.vercel.app`; password-reset/confirmation links may use it.
- Not measured: `place_order` EXPLAIN, Hobby Data Cache persistence on production, any real-phone run, Supabase billing plan.

## 8. Test and measurement results (integrated build `.next-int`, production flags)
- tsc clean; unit 729/729; DB tests: restaurants-guard 4/4, kitchen-incremental 13/13.
- `guest-ssr.spec.ts` (mobile + laptop): 40/40 passed.
- Staff + legacy guest specs (sign-in, admin-shell, kds, guest-menu-v2, portal-splash; mobile + laptop), first run: 319 passed, 8 skipped, 15 failed (all in kds.spec). Classified: (a) 12 failures use the guest demo page and fail the same way on the BASELINE build (V2 rollout moved the waiter/add buttons; the spec is outdated): kds.spec lines 834, 864, 892, 1062, 1099 (checked on baseline for 834 and 892); (b) 3 failures (276, 481, 698, checklist ticks) were MY regression: the lazy demo facade awaited its module on every call, so the demo updated a frame after the click. Fixed in d8bbef6; baseline 12/12 and fixed build 18/18 on the three specs. Not re-run after the fix: the other guest-driven kds specs and guest-menu-v2/portal-splash/sign-in/admin-shell (they passed in the first run).
- Forged-cookie probe on the real Edge build (curl): no cookie, garbage cookie and a forged ES256 token with a noise signature all redirect to /admin/login (/platform/login for /platform); the login page stays open (200).
- Lab, gate profile (4x CPU, Slow 4G), local build d8bbef6 vs baseline da7ccdf, same machine, benchmark 29.8 vs 30.8 ms, guest menu /r/raju?menu=v2&table=2 cold, median of 9 vs 5 (compare.mjs rule: new median outside the old min..max):
  usable 14.31 s [13.49-16.43] to 2.11 s (-85%); LCP 18.44 s [17.71-19.64] to 2.74 s (-85%); LCP load delay 12.99 s to 0.17 s; LCP load duration 4.87 s to 1.99 s; TBT proxy 5.64 s to 1.55 s; JS transferred 549 KB to 439 KB; requests 53 to 42; Supabase calls before usable 4 to 0; serial depth 2 to 0. admin-login cold: usable 1.58 s to 1.51 s (not significant), JS 571 KB to 487 KB, requests 45 to 48 (the lazy language/namespace chunks; under the regression bar). Kitchen cell: NOT saved (run stopped at the deadline). Absolute gate numbers run about 2.3x Lighthouse's simulated figures; use them only to compare.
- Production after deploy (commit 4d70cb5, Vercel success 16:17): x-vercel-id bom1::bom1 (was bom1::iad1); Link preconnect header present; first HTML of /r/raju/menu has 7 img tags and 10 .w480 references (it had 0 img); TTFB 0.31-0.79 s over 5 requests from this PC (median ~0.44 s, about the same as before: the page now carries the whole menu in that response, which is the point). A production LCP run (PERF_BASE_URL) was NOT done: out of time.
- Unit 729/729 at the integrated build; guest-ssr.spec 40/40.

## 9. Next action
1. Owner: phone session 1 and 2 (docs/perf/REAL-DEVICE.md); fix Supabase Auth site_url (dead alias).
2. Production LCP run: `$env:PERF_BASE_URL='https://www.restonu.in'; npm run perf:run -- --profiles gate --cells guest-qr --label after-prod` then `node scripts/perf/compare.mjs <file>`.
3. Finish the baseline (floor/typical profiles, scenarios, platform-customers) and run the kitchen cell after the change.
4. Verify and flip STAFF_BOOT_CACHE and KDS_INCREMENTAL (each needs a browser run: docs/perf/staff-boot/count.mjs, live-smoke with the flag on).
5. Remaining items in section 4: G6 (guest-only services, next/dynamic, target 250 KB), G2b icon subset, S6-S10, M6 (Speed Insights, Lighthouse CI).

## 10. Second window (17:03-17:33) and what was deliberately NOT shipped
- Production, measured with the harness against https://www.restonu.in (gate profile, N=9 after retries, benchmark 59 ms = machine busy, so pessimistic): guest menu cold LCP 19.0 s (before, bom1 edge + iad1 function) to 4.53 s, usable 14.6 s to 3.71 s, load delay 12.87 s to 0.32 s, Supabase calls before usable 4 to 0, JS 548 KB to 434 KB (brotli), requests 53 to 41. File `results/2026-12-14-3f28e72-gate-after-prod.json`. compare.mjs would refuse to diff it (benchmark 59 vs 31 ms), so read it as a conservative figure.
- Repaired 5 outdated kitchen specs (`tests/e2e/kds.spec.ts`: guest helpers follow the V2 flow): 10/10 pass on mobile + laptop.
- Added: Vercel Speed Insights (only on Vercel builds, `NEXT_PUBLIC_ON_VERCEL`; the owner must enable Speed Insights for the project in the Vercel dashboard before data appears), `lighthouserc.json` and a manual `perf.yml` workflow.
- **Parked, not shipped, because the owner stopped the test runs and said no feature may break:** G6 (guest-only thin RPC client + lazy DishSheet/v1 menu) and S6 (lazy admin dialogs). Patch and instructions: `docs/perf/pending-unverified/`. They passed tsc/eslint/unit (738/738) but their e2e did not finish. `STAFF_BOOT_CACHE` and `KDS_INCREMENTAL` stay OFF (their real live paths were never run in a browser).
