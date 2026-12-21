-- Rollback for supabase/migrations/20261222130000_qr_scans.sql: the functions and the table go away (every recorded scan is DELETED).
-- Deploy the code that no longer calls record_qr_scan / platform_qr_scans first (the guest menu tolerates the function being absent: the beacon never throws).
-- Never applied automatically; run with: node scripts/apply-migration.mjs <this file>
drop function if exists public.platform_qr_scans_live();
drop function if exists public.platform_qr_scans(date, date, uuid);
drop function if exists public.record_qr_scan(uuid, integer, text, text);
drop table if exists public.qr_scans;
