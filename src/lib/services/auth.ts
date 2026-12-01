// Staff sign-in. The demo accounts (for the demo restaurant) are checked first and never touch the network; everything else is real
// Supabase Auth with a cookie session, which the server's route guard shares. After signing in, the person's memberships (which
// restaurants they work for, and as what) are read under row-level security, so an account that belongs to nobody gets nowhere.
import { supabase } from '@/lib/supabase/client';
import type { Membership, SignInResult, StaffRole, StaffSession } from './types';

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

const normalise = (email: string) => email.trim().toLowerCase();
const ROLE_RANK: Record<StaffRole, number> = { owner: 0, manager: 1, kitchen: 2, waiter: 3 };

function setDemoCookie(on: boolean) {
  document.cookie = on ? `${DEMO_COOKIE}=1; path=/; max-age=${60 * 60 * 24}; SameSite=Lax` : `${DEMO_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

export async function signInStaff(email: string, password: string): Promise<SignInResult> {
  const address = normalise(email);

  const demoRole = DEMO_ACCOUNTS[address];
  if (demoLoginEnabled() && demoRole) {
    if (password !== DEMO_PASSWORD) return { ok: false, reason: 'invalid-credentials' };
    const session: StaffSession = { userId: `demo-${demoRole}`, email: address, role: demoRole, restaurantId: 'demo-restaurant', isDemo: true };
    try {
      // localStorage, not sessionStorage: a kitchen tab and an admin tab opened from here share one demo sign-in.
      window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
    } catch {
      /* blocked storage: the sign-in still succeeds for this visit */
    }
    setDemoCookie(true);
    return { ok: true, session };
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email: address, password });
  if (error || !data.user) {
    const e = error as { status?: number; code?: string; name?: string; message?: string } | null;
    if (e?.status === 429 || e?.code === 'over_request_rate_limit') return { ok: false, reason: 'rate-limited' };
    if (e?.name === 'AuthRetryableFetchError' || /failed to fetch|network/i.test(e?.message ?? '')) return { ok: false, reason: 'network' };
    if (e?.status === 400 || e?.code === 'invalid_credentials') return { ok: false, reason: 'invalid-credentials' };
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
  return { ok: true, session: buildSession(data.user.id, address, loaded) };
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

function buildSession(userId: string, email: string, memberships: Membership[]): StaffSession {
  const wanted = readActive(userId);
  const active = memberships.find((m) => m.restaurantId === wanted) ?? memberships[0];
  return { userId, email, role: active?.role ?? null, restaurantId: active?.restaurantId ?? null, isDemo: false, memberships };
}

/** Who is signed in on this device, or null. Reads the demo session first, then the Supabase session. */
export async function getStaffSession(): Promise<StaffSession | null> {
  try {
    const demo = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (demo && demoLoginEnabled()) return JSON.parse(demo) as StaffSession;
  } catch {
    /* ignore a corrupt demo session */
  }
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  const memberships = await loadMemberships(user.id);
  if (!memberships || memberships.length === 0) return null;
  return buildSession(user.id, user.email ?? '', memberships);
}

export async function signOutStaff(): Promise<void> {
  try {
    window.localStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    /* ignore */
  }
  setDemoCookie(false);
  await supabase.auth.signOut();
}
