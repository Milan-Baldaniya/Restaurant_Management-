# Rules for every agent working on the speed program

Read first: `docs/perf/PROGRESS.md` (requirements, decisions, status), `docs/perf/RESEARCH.md` (verified methods), `docs/perf/DIAGNOSTICS.md` (live measurements), and the approved plan `C:\Users\MILAN\.claude\plans\pasted-content-id-84cd-i-want-sorted-quokka.md` (your item's row in section 4). Also `AGENTS.md` (project rules: M3 tokens only, no colour literals, motion via `m3-motion.js`).

## Non-negotiables
1. **Design is frozen.** No page may look different. The guest menu keeps its exact design and **every photo on dish/item cards, category cards and logos stays** (same position, size, crop, look). Never remove, hide, defer behind a tap, blur or replace a photo. Transient states may not add new visuals (no new skeletons, placeholders or spinners: reuse what exists). The home page `/` is not touched.
2. **Nothing may weaken** tenant isolation (RLS), the QR table-token check, server-side order pricing, or the printed QR URLs `/r/<slug>?menu=v2&table=N&t=<token>`.
3. **Every behaviour change is behind a flag (default OFF)** in `src/lib/flags.ts` (add a flag there if you need one, edit only that line) or is a single revertible change. The lead flips flags after measurement.
4. **A change only counts as faster with a measurement** (before and after). Report deterministic counters you can get cheaply (bytes, requests, serial round trips, gzip JS, ms in SQL, commits per second). Do not claim an LCP/INP gain: the lead measures those with `scripts/perf` at integration.
5. **Stop rule:** skip any fix whose measured share is under ~10 ms or ~20 KB, and say so.

## Working in the shared tree
- One shared working tree. **Edit only the files in your ownership list.** If you need a change in a file you do not own, do not edit it: describe it exactly in your report under "Requests to others".
- **Never run `git add/commit/push/checkout/stash/reset`.** The lead commits. Do not edit `docs/perf/PROGRESS.md` (the lead updates it from your report). You may create new files under `docs/perf/` named for your item.
- If `tsc`/eslint reports errors in files you do not own, another agent is mid-edit: ignore them, re-run later. Only your own errors matter.
- Temp files go to the scratchpad `C:\Users\MILAN\AppData\Local\Temp\claude\c--Users-MILAN-Downloads-restaurant-management\5973c614-3f77-4a10-b0f6-199b01b563d9\scratchpad` (not `/tmp`). Never print secrets (`.env`, tokens, JWTs, passwords).
- RAM is tight (about 4 GB free). **Builds and Playwright/e2e take a lock** (atomic `mkdir`), everything else (tsc, eslint, unit tests) does not:
  ```bash
  LOCK="C:/Users/MILAN/AppData/Local/Temp/claude/c--Users-MILAN-Downloads-restaurant-management/5973c614-3f77-4a10-b0f6-199b01b563d9/scratchpad/build.lock"
  until mkdir "$LOCK" 2>/dev/null; do sleep 20; done      # take the lock (waits if another agent builds)
  ... NEXT_DIST_DIR=.next-<yourid> npx next build ... ; ... playwright ... ; kill the server you started ...
  rmdir "$LOCK"                                           # ALWAYS release, also after a failure
  ```
  Use your own `NEXT_DIST_DIR=.next-<yourid>` and your own `PW_PORT`/`-p` port. Never touch `.next-perf` (the baseline build served on port 3190 by the measurement agent). Delete your `.next-<yourid>` folder when you finish.

## Tests (owner's rule: short and targeted; never the full e2e suite, ~945 tests, hours)
- `npx tsc --noEmit`, eslint on touched files, the unit tests of touched modules (`node --experimental-strip-types --no-warnings --test tests/unit/<file>.test.mjs`), DB tests of touched SQL (`node --experimental-strip-types --no-warnings --test tests/db/<file>.test.mjs`).
- At most one or two touched e2e specs: `npx playwright test tests/e2e/<spec>.spec.ts --project=mobile --project=laptop --workers=2` (tablet only if tablet-specific), after a build under the lock (`PW_PORT=<port>`, `NEXT_DIST_DIR=.next-<id>`, see `playwright.config.ts`). Live specs need `node scripts/tenants.mjs e2e-setup` (already run).
- Say plainly what was NOT run.

## Database changes
Additive and idempotent migrations in `supabase/migrations/<timestamp>_<name>.sql`, a rollback in `supabase/rollbacks/<same>.down.sql`, a DB test in `tests/db/`, applied with `node scripts/apply-migration.mjs <file>` (single Supabase project, dummy data, no staging). Measure before and after like `docs/perf/plans/d3a-before-after.json` (a block that always raises so nothing is stored). Use only `e2e-*` tenants for writes; `patel-fastfood` and `raju` are read-only. Back up before anything destructive.

## Final report (your last message)
Files created/changed; what you verified (commands and results); what you did NOT verify; flag name and state; deterministic before/after numbers; decisions and risks; "Requests to others"; anything uncertain labelled as inference.
