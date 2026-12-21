# QR scan analytics (company portal) and the table rules

Built 2026-12-22. The company sees how often each customer restaurant's table QR codes are scanned: live, per day, per month, per hour of the day, per restaurant and per table, at **/platform/qr-scans** (phone and laptop). History starts the day it shipped: nothing recorded scans before.

## What counts as a scan

A **device opening a valid table QR link**: the table exists and is switched on, and the secret in the link (`&t=`) matches when it is given or required (the same rule as `guest_entry`). Decided by the database function `record_qr_scan` (`supabase/migrations/20261222130000_qr_scans.sql`):
- one scan per device per table per **30 minutes** (a re-scan after that counts again);
- at most 120 per table per hour;
- script-running robots (Googlebot, uptime checks, Lighthouse) are ignored by user-agent; link previews (WhatsApp, Facebook) do not run the page's script, so they never reach it;
- a refresh or a move inside the menu is not a scan: the address is tidied to `/r/<slug>/menu` right after the first load, which carries no table.

The device key the menu already keeps (`guest_key`, `src/lib/guest-session.ts`) is stored only as `sha256(key || restaurant id)`: it cannot be linked to orders, reviews or another restaurant. **Visitors** therefore means devices counted per restaurant (a device that scanned at two restaurants is two). The owner's own test scans count like anyone's.

## How a scan is sent

`src/lib/scan.ts` `recordScan` runs in the browser **after** the menu is up, in idle time, fire-and-forget; it never throws and shows nothing. Two call sites: `GuestBootstrap.tsx` (the server-drawn entry, which reads `t` before the address is tidied) and `EntryPage.tsx` (the browser fallback). Demo restaurants are skipped. Kill switch: set `NEXT_PUBLIC_RM_QR_SCANS=off` and redeploy. Not done inside `guest_entry` (it is `stable`, on the awaited path, and also runs for no-table lookups), nor in middleware (it does not cover `/r/*`).

## The module

- SQL for the portal (company staff only: `app.require_platform()`; owners and the public key get `42501`): `platform_qr_scans(from, to, restaurant?)` and `platform_qr_scans_live()`. Days and months are in **Asia/Kolkata**, so restaurants add up; every day of a range is present, zero where nothing happened; a range is at most 366 days.
- Page: `src/components/platform/qr-scans/` (`QrScansPage`, `RangeBar`, `LivePanel`, `BarChart`, `RankList`, `ScanTable`, `useLiveData`). The period and the restaurant are in the address (`?range=30d`, `?range=custom&from=…&to=…`, `?restaurant=<id>`), so a view can be sent. Charts are hand-made SVG from M3 tokens (no library): a tap or the arrow keys choose a bar, the readout says it in words, a hidden table carries the figures for screen readers.
- Real time: the live panel asks again every 10 seconds while the tab is visible (and at once on return); a range that reaches today refreshes every minute.
- Pure helpers (ranges in India's days, change against the period before, chart scale, CSV): `src/lib/platform/qr-scans.ts`, tested in `tests/unit/qr-scans.test.mjs`.
- Strings: `platform.qrScans.*` in en/hi/gu (hi/gu written by hand: they need a native read).

## Tables: no defaults, and what was kept

- A new restaurant starts with **no tables** (`20261222120000_no_default_tables.sql` removed the six inserted by `platform_create_customer` and `create_restaurant`; `scripts/tenants.mjs create` makes none, the `e2e-setup` fixtures still make 0-5). The owner adds the tables he prints (`tables_add`, numbered from 1); the Tables page has an empty state. A link without `?table=` is takeaway and needs no table.
- The real customers keep exactly the tables whose QR codes were printed (the PDFs in `onboarding/`): `scripts/clean-tables.mjs` (dry run by default, `--apply` writes a backup to `onboarding/backups/` first, refuses a table that has orders, waiter calls or reviews, never changes a kept table's number or `qr_token`, and prints a fingerprint check at the end). Ghughra's T1-T3 were switched on again (the owner had switched them off on 16 Dec, so the printed codes said "invalid table"); the parcel table 0 stays where it exists.

## Tests

`tests/db/qr-scans.test.mjs` (counting rules, hashing, robots, throttle, access, the analysis and the live view), `tests/unit/qr-scans.test.mjs`, `tests/e2e/platform-qr-scans.spec.ts` (run with `--workers=1`; also the empty Tables page and a real guest's scan counted once), and the updated `plans`/`tenancy` DB tests (no default tables).
