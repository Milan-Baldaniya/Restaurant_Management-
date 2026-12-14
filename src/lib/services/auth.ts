// Staff sign-in. The demo accounts (for the demo restaurant) are checked first and never touch the network; everything else signs in
// with Supabase Auth from the browser (email directly; a 10-digit mobile number via `signInWithIdentifier`, which falls back to the
// server only for accounts that have a real email) and keeps a cookie session.
// After signing in, the person's memberships (which restaurants they work for, and as what) are read under row-level security.
import { isSyntheticAuthEmail } from '@/lib/credentials';
import { signInWithIdentifier } from '@/lib/auth/signInWithIdentifier';
import { supabase } from '@/lib/supabase/client';
import { FLAGS } from '@/lib/flags';
import { clearBootCopy, readBootCopy, writeBootCopy, type BootRestaurant } from '@/components/staff/bootCache';
import { RESTAURANT_COLUMNS, toRestaurantFromRow, type RestaurantRow } from './supabase/restaurant';
import type { Membership, ModuleConfig, RestaurantInfo, SignInResult, StaffRole, StaffSession } from './types';

const DEMO_PASSWORD = 'demo1234';
const DEMO_ACCOUNTS: Record<string, StaffRole> = {
  'owner@demo.test': 'owner',
  'rahul@demo.test': 'manager',
  'kitchen@demo.test': 'kitchen',
  'dev@demo.test': 'waiter',
};
const DEMO_SESSION_KEY = 'rm:v1:demo-session';
const ACTIVE_KEY = 'rm:v1:active-restaurant';
/** Marks a demo visit for the server's route guard. It opens the page's own check, never any live data. */
const DEMO_COOKIE = 'rm-demo';

/** Offer the demo account on the sign-in page. Set NEXT_PUBLIC_DEMO_LOGIN=false to remove it from a deployment. */
export const demoLoginEnabled = () => process.env.NEXT_PUBLIC_DEMO_LOGIN !== 'false';
export const DEMO_EMAIL = 'owner@demo.test';
export { DEMO_PASSWORD };

const normalise = (identifier: string) => identifier.trim().toLowerCase();
const ROLE_RANK: Record<StaffRole, number> = { owner: 0, manager: 1, kitchen: 2, waiter: 3 };

function setDemoCookie(on: boolean) {
  document.cookie = on ? `${DEMO_COOKIE}=1; path=/; max-age=${60 * 60 * 24}; SameSite=Lax` : `${DEMO_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

/**
 * Returns the user-facing login identifier for a Supabase Auth user, never exposing the internal synthetic email
 * (`mobile-<10>@phone.restaurant.local`) used for mobile-only accounts.
 */
export function displayLoginFromUser(user: { email?: string | null; user_metadata?: Record<string, unknown> }): string {
  const meta = user.user_metadata ?? {};
  const mobile = typeof meta.mobile === 'string' ? meta.mobile : '';
  if (meta.has_real_email === false) return mobile;
  const email = user.email ?? '';
  if (isSyntheticAuthEmail(email)) return mobile;
  return email;
}

export async function signInStaff(identifier: string, password: string): Promise<SignInResult> {
  const address = normalise(identifier);

  const demoRole = DEMO_ACCOUNTS[address];
  if (demoLoginEnabled() && demoRole) {
    if (password !== DEMO_PASSWORD) return { ok: false, reason: 'invalid-credentials' };
    const session: StaffSession = {
      userId: `demo-${demoRole}`,
      email: address,
      loginId: address,
      mobile: null,
      role: demoRole,
      restaurantId: 'demo-restaurant',
      isDemo: true,
    };
    try {
      // localStorage, not sessionStorage: a kitchen tab and an admin tab opened from here share one demo sign-in.
      window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
    } catch {
      /* blocked storage: the sign-in still succeeds for this visit */
    }
    setDemoCookie(true);
    return { ok: true, session };
  }

  const signedIn = await signInWithIdentifier(identifier, password);
  if (!signedIn.ok) return { ok: false, reason: signedIn.reason };

  // STAFF_BOOT_CACHE: the session has just been written, so reading it is local (no getUser round trip), and ONE query returns the person's
  // restaurants with their modules, which also primes the copy the staff screens start from.
  if (FLAGS.STAFF_BOOT_CACHE) {
    const booted = await finishSignInBooted();
    if (booted) return booted;
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    const e = error as { name?: string; message?: string } | null;
    if (e?.name === 'AuthRetryableFetchError' || /failed to fetch|network/i.test(e?.message ?? '')) return { ok: false, reason: 'network' };
    return { ok: false, reason: 'unknown' };
  }

  const loaded = await loadMemberships(data.user.id);
  if (!loaded) {
    await supabase.auth.signOut();
    return { ok: false, reason: 'network' };
  }
  // Signed in, but a member of no restaurant: nothing in the staff screens is theirs.
  if (loaded.length === 0) {
    await supabase.auth.signOut();
    return { ok: false, reason: 'not-staff' };
  }
  const loginId = displayLoginFromUser(data.user);
  const mobile = typeof data.user.user_metadata?.mobile === 'string' ? data.user.user_metadata.mobile : null;
  return { ok: true, session: buildSession(data.user.id, loginId, loaded, mobile) };
}

/** Every restaurant this person actively works for, or `null` when the lookup itself failed (so a blip is not read as "no access"). */
async function loadMemberships(userId: string): Promise<Membership[] | null> {
  const { data, error } = await supabase
    .from('restaurant_users')
    .select('role, restaurant_id, restaurants ( id, name, slug )')
    .eq('user_id', userId)
    .eq('is_active', true);
  if (error) return null;
  return (data as any[])
    .filter((row) => row.restaurants)
    .map((row) => {
      const restaurant = Array.isArray(row.restaurants) ? row.restaurants[0] : row.restaurants;
      return { restaurantId: row.restaurant_id as string, slug: restaurant.slug as string, name: restaurant.name as string, role: row.role as StaffRole };
    })
    .sort((a, b) => ROLE_RANK[a.role] - ROLE_RANK[b.role] || a.name.localeCompare(b.name));
}

function readActive(userId: string): string | null {
  try {
    return window.localStorage.getItem(`${ACTIVE_KEY}:${userId}`);
  } catch {
    return null;
  }
}

/** Chooses which restaurant a person with several is working in. Takes effect on the next load of a staff page. */
export function setActiveRestaurant(userId: string, restaurantId: string) {
  try {
    window.localStorage.setItem(`${ACTIVE_KEY}:${userId}`, restaurantId);
  } catch {
    /* the choice just won't persist */
  }
}

function buildSession(userId: string, loginId: string, memberships: Membership[], mobile: string | null = null): StaffSession {
  const wanted = readActive(userId);
  const active = memberships.find((m) => m.restaurantId === wanted) ?? memberships[0];
  return {
    userId,
    email: loginId,
    loginId,
    mobile,
    role: active?.role ?? null,
    restaurantId: active?.restaurantId ?? null,
    isDemo: false,
    memberships,
  };
}

/** The demo visitor's session kept in this browser, or null. */
function readDemoSession(): StaffSession | null {
  try {
    const demo = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (demo && demoLoginEnabled()) {
      const parsed = JSON.parse(demo) as StaffSession;
      return { ...parsed, loginId: parsed.loginId ?? parsed.email, mobile: parsed.mobile ?? null };
    }
  } catch {
    /* ignore a corrupt demo session */
  }
  return null;
}

/** Who is signed in on this device, or null. Reads the demo session first, then the Supabase session. */
export async function getStaffSession(): Promise<StaffSession | null> {
  const demo = readDemoSession();
  if (demo) return demo;
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  const memberships = await loadMemberships(user.id);
  if (!memberships || memberships.length === 0) return null;
  const loginId = displayLoginFromUser(user);
  const mobile = typeof user.user_metadata?.mobile === 'string' ? user.user_metadata.mobile : null;
  return buildSession(user.id, loginId, memberships, mobile);
}

export async function signOutStaff(): Promise<void> {
  try {
    window.localStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    /* ignore */
  }
  setDemoCookie(false);
  // The saved start-up copy (STAFF_BOOT_CACHE) belongs to whoever was signed in; nobody after them on this device may see it.
  clearBootCopy();
  await supabase.auth.signOut();
}

// ── The single start-up query (STAFF_BOOT_CACHE) ─────────────────────────────────────────────────────────────────────────

/** What a staff screen needs to start, put together from the boot query or from its saved copy. */
export interface StaffBoot {
  session: StaffSession;
  restaurant: RestaurantInfo | null;
  /** The restaurant's modules in sidebar order; null for the demo, whose own service answers. */
  modules: ModuleConfig[] | null;
  /** The restaurant's time zone as that read saw it; null for the demo. */
  timezone: string | null;
}

/** The parts of a Supabase user that the boot needs. */
export interface BootUser {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown>;
}

/**
 * ONE request instead of three in a row: the person's active memberships with each restaurant (the columns the app reads) and each
 * restaurant's modules, all under row-level security. `null` when the read itself failed (so a blip is not read as "no access"),
 * an empty list when the person belongs to no restaurant.
 */
export async function fetchBootRows(userId: string): Promise<BootRestaurant[] | null> {
  const { data, error } = await supabase
    .from('restaurant_users')
    .select(`role, restaurant_id, restaurants ( ${RESTAURANT_COLUMNS}, restaurant_modules ( module_key, is_enabled, sort_order, label ) )`)
    .eq('user_id', userId)
    .eq('is_active', true);
  if (error || !Array.isArray(data)) return null;
  const rows: BootRestaurant[] = [];
  for (const row of data as any[]) {
    const r = Array.isArray(row.restaurants) ? row.restaurants[0] : row.restaurants;
    if (!r) continue;
    const modules: ModuleConfig[] = (Array.isArray(r.restaurant_modules) ? r.restaurant_modules : [])
      .map((m: any) => ({ key: m.module_key, isEnabled: m.is_enabled === true, sortOrder: m.sort_order, label: m.label ?? {} }))
      .sort((a: ModuleConfig, b: ModuleConfig) => a.sortOrder - b.sortOrder);
    rows.push({
      restaurantId: row.restaurant_id as string,
      slug: r.slug as string,
      name: r.name as string,
      role: row.role as StaffRole,
      restaurant: toRestaurantFromRow(r as RestaurantRow),
      timezone: r.timezone as string,
      modules,
    });
  }
  return rows;
}

/** The session, restaurant, modules and time zone for this person, from the rows of the boot query (or of its saved copy). */
export function assembleBoot(user: BootUser, rows: BootRestaurant[]): StaffBoot {
  const memberships: Membership[] = rows
    .map((r) => ({ restaurantId: r.restaurantId, slug: r.slug, name: r.name, role: r.role }))
    .sort((a, b) => ROLE_RANK[a.role] - ROLE_RANK[b.role] || a.name.localeCompare(b.name));
  const mobile = typeof user.user_metadata?.mobile === 'string' ? user.user_metadata.mobile : null;
  const session = buildSession(user.id, displayLoginFromUser(user), memberships, mobile);
  const active = rows.find((r) => r.restaurantId === session.restaurantId) ?? rows[0];
  return { session, restaurant: active?.restaurant ?? null, modules: active?.modules ?? null, timezone: active?.timezone ?? null };
}

export type BootStart =
  | { kind: 'none' }
  | { kind: 'demo'; session: StaffSession }
  | { kind: 'live'; user: BootUser; cached: StaffBoot | null; cachedAt: number | null };

/**
 * The first, local step of a staff screen's start: the demo visitor, or the signed-in person read from the stored session (no network
 * unless the access token has to be renewed), with the saved copy of their start-up data when there is a fresh enough one.
 */
export async function startStaffBoot(): Promise<BootStart> {
  const demo = readDemoSession();
  if (demo) return { kind: 'demo', session: demo };
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return { kind: 'none' };
  const copy = readBootCopy(user.id);
  return { kind: 'live', user, cached: copy ? assembleBoot(user, copy.rows) : null, cachedAt: copy ? copy.savedAt : null };
}

/** Asks the boot query again and keeps the answer as the new saved copy. `'failed'` when the read failed, `null` when the person belongs to no restaurant. */
export async function refreshStaffBoot(user: BootUser): Promise<StaffBoot | 'failed' | null> {
  const rows = await fetchBootRows(user.id);
  if (rows === null) return 'failed';
  if (rows.length === 0) {
    clearBootCopy(user.id);
    return null;
  }
  writeBootCopy(user.id, rows);
  return assembleBoot(user, rows);
}

/** Sign-in, second half: the person from the stored session (just written, so no round trip) and the one boot query. `null` when no session can be read (the caller then does it the long way). */
async function finishSignInBooted(): Promise<SignInResult | null> {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  const booted = await refreshStaffBoot(user);
  if (booted === 'failed') {
    await supabase.auth.signOut();
    return { ok: false, reason: 'network' };
  }
  // Signed in, but a member of no restaurant: nothing in the staff screens is theirs.
  if (booted === null) {
    await supabase.auth.signOut();
    return { ok: false, reason: 'not-staff' };
  }
  return { ok: true, session: booted.session };
}
