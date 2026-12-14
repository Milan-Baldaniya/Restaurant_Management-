# Speed harness: how to run it and how to read the results

"Faster" in the speed program means a number that can be reproduced, not an opinion. This folder and `scripts/perf/` are the tools that make the numbers. Read `docs/perf/PROGRESS.md` for the program itself.

## What it measures

A real Chromium loads each page like a **Galaxy-A15-class Android phone on Slow 4G**: 412x823 screen, 1.75x pixel density, a mobile user agent, and CPU and network slowed through the Chrome DevTools Protocol. Three profiles (`scripts/perf/profiles.mjs`):

| Profile | CPU | Network | Use |
|---|---|---|---|
| `gate` | 4x slower | Slow 4G (1.6 Mbps, 150 ms) | the number every change is judged on |
| `floor` | 6x slower | Slow 4G | the page must still be usable on a weaker phone |
| `typical` | 4x slower | Fast 4G (9 Mbps) | day-to-day checking, never a gate |

The Slow 4G numbers are copied from Lighthouse's own constants (`node scripts/perf/profiles.mjs --check` proves they still match), so the harness is comparable with `npm run test:lh`. The difference: Lighthouse normally models the slowdown, the harness really applies it to a real page load.

For each page and each sample (a fresh browser context every time, five samples, nine when the spread is over 25 percent) it records:

- **Usable time**: when the page has what a person needs, defined per page with DOM selectors in `scripts/perf/routes.mjs` (for example: the first dish card is visible; the admin overview shows its first figure; the kitchen shows its first ticket). No performance marks exist in the app, so the same definition works on any commit.
- **LCP** (largest contentful paint) and its four parts: server response (TTFB), load delay (waiting before the image/text request starts), load duration, render delay. Plus the LCP element, FCP, CLS and INP.
- **TBT proxy**: the part of every main-thread task over 50 ms that starts after first paint (a stand-in for Lighthouse's Total Blocking Time; compare it only with itself).
- **The numbers that never wobble** (deterministic counters): bytes per resource type, request count, JavaScript bytes transferred, every Supabase call with its start, duration and size, how many Supabase calls happen before the page is usable, and the **serial depth** (the longest chain of calls where each starts after the previous one finished: the "round trips in a row" figure).
- **Scenarios**: staff sign-in (press the button until the admin shell shows), a kitchen "Accept" tap (the time until the screen changes and what the app fetched afterwards), guest menu search typing and opening a dish. The kitchen is also watched for 10 seconds with nobody touching it (idle long-task milliseconds).
- **A CPU micro-benchmark before every sample.** This laptop's speed changes with heat and with other programs. A sample taken while the machine was busy is set aside and taken again. `compare.mjs` refuses to compare two runs whose benchmark differs by more than 15 percent.

Pages (cells): `home` (report only), `guest-qr` (Raju table 2 as the printed QR link, with its real token), `admin-login`, `platform-login`, signed-in `admin`, `admin-menu`, `kitchen`, `platform`, `platform-customers` (cold and warm), plus the scenarios `scn-guest-interact`, `scn-kitchen-advance`, `scn-signin`.

Signed-in pages use the isolated test restaurant **e2e-perf** (a copy of Raju's menu, a standard kitchen board of 4 new / 2 in progress / 1 ready tickets and 40 closed orders) created by `node scripts/perf/setup.mjs` in the dummy-data Supabase project. Nothing touches a real restaurant. Remove it with `node scripts/tenants.mjs e2e-teardown perf`.

## Run it

You need the e2e accounts (`node scripts/tenants.mjs e2e-setup` was run; `E2E_PASSWORD` is in `.env.local`) and a browser: Playwright's own Chromium, or set `PW_CHANNEL=chrome` (or `msedge`) to use the installed one.

1. **Build a production build into its own folder and serve it** (a dev server gives meaningless numbers). In PowerShell:
   ```
   $env:NEXT_DIST_DIR='.next-perf'; npm run build
   $env:NEXT_DIST_DIR='.next-perf'; npx next start -p 3190
   ```
   Never build into `.next-perf` from a changed working tree if you want the baseline: it is the reference build of tag `perf-baseline` (commit d43f3c0).
2. **Close other heavy programs** (Chrome windows, IDEs, builds). Other work on the machine shows up as noise; the benchmark catches it, but a quiet machine finishes faster.
3. In a second terminal:
   ```
   npm run perf:run                                          # every cell, all three profiles
   npm run perf:run -- --profiles gate --cells guest-qr      # one profile, one page
   npm run perf:run -- --n 3 --label try                     # a quick look
   ```
   Useful options: `--caches cold|warm|both`, `--no-scenarios`, `--scenario-profiles gate,floor`, `--no-extend`, `--max-n 9`. A deployed site instead of the local server: `$env:PERF_BASE_URL='https://www.restonu.in'` (the only way to see the Vercel region and function effects; its JS bytes are brotli, the local server's are gzip). The local port is `PERF_PORT` (default 3190).
4. Results go to `docs/perf/results/<date>-<sha7>-<profile>.json` (a name already used gets `-2`, never overwritten; `--label x` adds a word). Print one as a table: `node scripts/perf/report.mjs <file> --ranges`.

## Compare, and the rule

```
node scripts/perf/compare.mjs docs/perf/results/<new-file>.json            # against docs/perf/BASELINE.json, same profile
node scripts/perf/compare.mjs <new-gate>.json <new-floor>.json --cells guest-qr,admin
```

The rule of the program: **a change counts as faster only if its new median is outside the old min..max range.** Otherwise the table says "no measurable gain". A **REGRESSION** flag needs the new median to be more than 10 percent worse **and** more than 2 MAD (median absolute deviation) worse. Counters that cannot vary (bytes, requests, serial depth) have min = max, so any change counts. It refuses (exit 2) when the CPU benchmark differs by more than 15 percent; `--force` overrides, read the result with care.

The blessed baseline is `docs/perf/BASELINE.json`. It is changed only by an explicit command: `node scripts/perf/report.mjs --bless <gate.json>,<floor.json>,<typical.json>`.

Two runs of the same commit must agree (that is the harness's own test, recorded in `docs/perf/PROGRESS.md`); if they do not, the machine was not quiet.

## The "no page looks different" gate (pixel diff)

```
npm run perf:visual -- --capture docs/perf/visual      # take the baseline pictures (already done from the baseline build)
npm run perf:visual -- --compare perf-baseline         # capture the CURRENT build and diff it against docs/perf/visual
```
Eleven pages at three screen sizes (375x812, 768x1024, 1280x800): the mock guest menus, Raju's live menu, both sign-in pages, and with the demo cookie the admin overview, menu, orders and the kitchen. Reduced motion, animations off, the clock frozen, fonts and every photo loaded before each picture, volatile regions (kitchen timers) masked. `--compare` writes `docs/perf/visual-diff/report.md` (differing pixel count and share per picture, diff pictures in red) and exits 1 when a picture differs by more than 0.05 percent (anti-aliasing noise).

**Photos are checked separately.** For every guest page the baseline holds `photos-<page>.json`: each `<img>` with its box, natural size, `object-fit`, `object-position`, computed size and source (host + path), at every screen size and on every category tab. `--compare` reports a mismatch if the number of photos, a box (1 px tolerance), the crop (`object-fit` / `object-position`) or the computed size changed. A different file behind the same `<img>` (a thumbnail) is only counted ("files swapped"), pixel noise inside a photo is expected, but its position, size and crop must be identical.

## Bundle size and budgets

```
$env:NEXT_DIST_DIR='.next-perf'; npm run perf:bundle      # per-route first-load JS table + docs/perf/bundles/<sha7>.json
$env:NEXT_DIST_DIR='.next-perf'; npm run perf:budget      # exits 1 when a route is over its budget in docs/perf/budgets.json
$env:PERF_BUDGET='warn'; npm run perf:budget              # report only (how CI starts)
node scripts/perf/budget.mjs --ratchet                    # after a win: lower the budgets of routes that are now under (explicit, never automatic)
node scripts/check-landing-budget.mjs --route=/admin --dist=.next-perf   # the older one-route report, same method
```
First-load JavaScript of a route = its page entry + every layout above it + the framework files, gzip level 9, in KiB. **Note:** `next build` prints a smaller "First Load JS" and the older doc figures (guest menu 522, `/admin` 474) were smaller too, because both leave out the layouts' own chunks; a real browser loads them (checked against `/admin/login` and `/r/raju/menu`). Budgets start 5 percent below the baseline sizes on purpose (they are the first target), so today's build is over them and passes only with `PERF_BUDGET=warn`.

**What is inside a chunk (treemap):** run the analyzer build (it is inert unless `ANALYZE=true`). In PowerShell:
```
$env:ANALYZE='true'; $env:NEXT_DIST_DIR='.next-analyze'; npm run build
```
It writes `.next-analyze/analyze/client.html` (open it in a browser); delete the folder afterwards. Use a folder other than `.next-perf`.

## Cross-check with Lighthouse

```
$env:CHROME_PATH='C:/Program Files/Google/Chrome/Application/chrome.exe'
npx lighthouse "http://localhost:3190/r/raju?menu=v2&table=2&t=<token>" --only-categories=performance --output=json --output-path=./lighthouse-raju.json --chrome-flags="--headless=new"
```
Lighthouse (simulated mobile) and the harness (really throttled) should land in the same range for LCP; they will not be identical (see the baseline notes in `PROGRESS.md`).

## Real phone

`docs/perf/REAL-DEVICE.md` (for the owner) and `scripts/perf/real-device.mjs`.

## Files

| File | What |
|---|---|
| `scripts/perf/profiles.mjs` | the three profiles, applied through CDP |
| `scripts/perf/run.mjs` | the runner |
| `scripts/perf/routes.mjs` | pages, "usable" selectors, scenarios |
| `scripts/perf/setup.mjs` | e2e-perf tenant, Raju menu copy, kitchen board, Raju's QR link |
| `scripts/perf/report.mjs`, `compare.mjs`, `lib/stats.mjs` | summaries, baseline, the rule |
| `scripts/perf/visual.mjs` | pixel baseline and compare, photos manifest |
| `scripts/perf/bundle.mjs`, `budget.mjs`, `lib/manifest.mjs` | per-route JS size and budgets |
| `scripts/perf/real-device.mjs` | five cold Lighthouse runs on a USB-connected phone |
| `scripts/perf/lib/*` | CDP network recorder, in-page collector (web-vitals), auth, CPU benchmark |
| `docs/perf/results/` | every run's JSON |
| `docs/perf/BASELINE.json`, `budgets.json`, `bundles/`, `visual/` | the references |

## What this does NOT measure

- A real phone (until `REAL-DEVICE.md` is done): the CPU slowdown is relative to this laptop, so absolute times are an imitation. Use them to compare commits, not to promise a number to a user.
- Network effects of a real operator (packet loss, radio wake-up), and for the local server the Vercel edge, region and cold starts (use `PERF_BASE_URL` for those).
- Interactions beyond the three scenarios, other browsers, iOS, in-app browsers (WhatsApp).
- A fully idle machine: other programs on the laptop add noise even though the benchmark filter removes the worst samples.
