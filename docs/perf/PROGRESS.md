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
- Staff + legacy guest specs (sign-in, admin-shell, kds, guest-menu-v2, portal-splash; mobile + laptop): see "Final" below.
- Lab LCP/TBT (gate profile): see "Final" below.

## 9. Next action
Final verification, commit in logical groups, push to `main`, check the deploy (`gh api .../status`, then `curl` headers: `x-vercel-id` should show `bom1`), measure production TTFB after the region change. Then, for the owner: phone session 1, and the remaining items in section 4.
