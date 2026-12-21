// Tells the company's analytics that a table's QR link was opened (record_qr_scan; see supabase/migrations/20261222130000_qr_scans.sql and docs/14-qr-scan-analytics.md).
// It runs in the browser AFTER the menu is up (idle time, never before the first paint), is fire-and-forget, and never throws or shows anything: counting a scan must not
// slow, change or break a guest's visit. The database decides what counts (a real, switched-on table, the right secret, one scan per device per table per 30 minutes,
// no robots); this file only avoids calling it twice for one visit.
import { getGuestKey } from '@/lib/guest-session';
import { isDemoSlug } from '@/lib/demo/slugs';
import { callRpc } from '@/lib/services/supabase/rpc';

/** Off switch without a deploy of code: set NEXT_PUBLIC_RM_QR_SCANS=off. */
const ENABLED = process.env.NEXT_PUBLIC_RM_QR_SCANS !== 'off';
const THIS_VISIT = new Set<string>();
const REMEMBER_MS = 30 * 60_000;

const sentKey = (restaurantId: string, table: number) => `rm:v1:scan:${restaurantId}:${table}`;

function alreadySent(restaurantId: string, table: number): boolean {
  const id = `${restaurantId}:${table}`;
  if (THIS_VISIT.has(id)) return true;
  THIS_VISIT.add(id);
  try {
    const at = Number(window.sessionStorage.getItem(sentKey(restaurantId, table)));
    if (at && Date.now() - at < REMEMBER_MS) return true;
    window.sessionStorage.setItem(sentKey(restaurantId, table), String(Date.now()));
  } catch {
    /* storage blocked: the database still counts one scan per device per 30 minutes */
  }
  return false;
}

export function recordScan({ slug, restaurantId, table, token }: { slug: string; restaurantId: string; table: { number: number } | null | undefined; token: string | null }): void {
  if (!ENABLED || typeof window === 'undefined' || !table || isDemoSlug(slug) || alreadySent(restaurantId, table.number)) return;
  const send = () => {
    callRpc('record_qr_scan', { p_restaurant: restaurantId, p_table: table.number, p_token: token, p_visitor: getGuestKey() }).catch(() => undefined);
  };
  // Not every browser has it (Safari before 2024 does not): then a short wait does the same job.
  if (typeof requestIdleCallback === 'function') requestIdleCallback(send, { timeout: 4000 });
  else setTimeout(send, 1500);
}
