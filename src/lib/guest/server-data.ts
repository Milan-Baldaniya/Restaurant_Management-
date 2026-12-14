// What the server needs to draw a guest menu itself (docs/perf G4): the restaurant and table of a QR scan, and the menu and offers of a restaurant.
//
// Everything goes through the same three database functions the browser uses (`guest_entry`, `guest_menu`, `guest_offers`), with the public (anon) key and NO cookies, so a
// guest can read exactly what they could read from the browser and nothing else, and the result can be shared between guests.
//   - `getEntry` is NEVER shared between requests: the table token is checked on every scan, so a rotated QR code stops working at once. (React `cache`: one call per request,
//     so `generateMetadata` and the page ask once.)
//   - `getGuestMenuData` is cached 60 s per restaurant (Next's Data Cache, tag `guest:<id>`) and purged by `revalidateTag` the moment an owner saves (api/admin/revalidate-menu).
//     A miss is one fast function call from the server's own region, so the cache is an optimisation and never a dependency. A cached menu can only be a DISPLAY issue:
//     `place_order` prices everything on the server again, and the browser refreshes the menu quietly a few seconds after it opens.
import 'server-only';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { toGuestMenu, toGuestOffers } from '@/lib/services/supabase/guest-mappers';
import { parseTableParam } from '@/lib/table-param';
import type { EntryResult, MenuCategory, Offer } from '@/lib/services/types';

/** The tag an owner's save purges: every cached piece of one restaurant's guest menu carries it. */
export const guestTag = (restaurantId: string) => `guest:${restaurantId}`;
/** How long a cached menu may be served before it is fetched again (an owner's save purges it sooner). */
export const GUEST_CACHE_SECONDS = 60;

let client: SupabaseClient | null = null;

/**
 * The address of the database for this process. Only the end-to-end tests may change it (GUEST_E2E_STUB=1 plus SUPABASE_SERVER_URL, a tiny stand-in for the database that the
 * browser-level request stubs of the older specs cannot reach); in every other process the one real address is used, whatever else is set.
 */
function serverUrl(): string {
  if (process.env.GUEST_E2E_STUB === '1' && process.env.SUPABASE_SERVER_URL) return process.env.SUPABASE_SERVER_URL;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error('NEXT_PUBLIC_SUPABASE_URL must be set.');
  return url;
}

function anon(): SupabaseClient {
  if (!client) {
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!key) throw new Error('NEXT_PUBLIC_SUPABASE_ANON_KEY must be set.');
    client = createClient(serverUrl(), key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  }
  return client;
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await anon().rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data as T;
}

/** Milliseconds spent on the database for this request, read back by the page (`Server-Timing` cannot be set from a page, so it is written into the document, `data-rm-server-timing`). */
export interface GuestTiming {
  entryMs?: number;
  menuMs?: number;
  menuCache?: 'hit' | 'miss' | 'stale';
}
const timingOfRequest = cache((): GuestTiming => ({}));
export const guestTiming = (): GuestTiming => timingOfRequest();

const since = (start: number) => Math.round((performance.now() - start) * 10) / 10;

/**
 * Which restaurant and table a QR link means, by the same rules as the browser's `resolveEntry` (services/supabase/index.ts): a link that names no real table ("?table=abc") still
 * needs the restaurant, to say whose menu it was meant to open. `tableParam` and `token` are the raw `?table=` and cleaned `?t=`.
 */
export const getEntry = cache(async (slug: string, tableParam: string | null, token: string | null): Promise<EntryResult> => {
  const start = performance.now();
  try {
    const parsed = parseTableParam(tableParam);
    if (parsed === 'invalid') {
      const base = await rpc<EntryResult>('guest_entry', { p_slug: slug, p_table: null, p_token: null });
      return base.status === 'ok' ? { status: 'invalid-table', restaurant: base.restaurant } : base;
    }
    return await rpc<EntryResult>('guest_entry', { p_slug: slug, p_table: parsed === 'none' ? null : parsed, p_token: token || null });
  } finally {
    guestTiming().entryMs = since(start);
  }
});

/** The menu and the live offers of a restaurant, already shaped (`toGuestMenu`, `toGuestOffers`), from the Data Cache when it holds them. */
export async function getGuestMenuData(restaurantId: string): Promise<{ categories: MenuCategory[]; offers: Offer[] }> {
  const start = performance.now();
  // `started`: a real call began (a miss, or a stale answer being renewed in the background); `finished`: one ended before this function answered (a miss).
  let started = false;
  let finished = 0;
  const options = { revalidate: GUEST_CACHE_SECONDS, tags: [guestTag(restaurantId)] };
  const menu = unstable_cache(
    async () => {
      started = true;
      const result = toGuestMenu(await rpc<unknown>('guest_menu', { p_restaurant: restaurantId }));
      finished += 1;
      return result;
    },
    ['guest-menu', restaurantId],
    options,
  );
  const offers = unstable_cache(
    async () => {
      started = true;
      const result = toGuestOffers(await rpc<unknown>('guest_offers', { p_restaurant: restaurantId }));
      finished += 1;
      return result;
    },
    ['guest-offers', restaurantId],
    options,
  );
  const [categories, liveOffers] = await Promise.all([menu(), offers()]);
  const timing = guestTiming();
  timing.menuMs = since(start);
  timing.menuCache = finished > 0 ? 'miss' : started ? 'stale' : 'hit';
  return { categories, offers: liveOffers };
}

/** `entry;dur=12.3, menu;dur=0.8;desc=hit`: the Server-Timing format, for the document's `data-rm-server-timing` attribute. */
export function serverTimingValue(timing: GuestTiming): string {
  const parts: string[] = [];
  if (timing.entryMs !== undefined) parts.push(`entry;dur=${timing.entryMs}`);
  if (timing.menuMs !== undefined) parts.push(`menu;dur=${timing.menuMs}${timing.menuCache ? `;desc=${timing.menuCache}` : ''}`);
  return parts.join(', ');
}
