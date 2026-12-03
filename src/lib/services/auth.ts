// Staff sign-in. The demo accounts (for the demo restaurant) are checked first and never touch the network; everything else goes
// through `/api/auth/login` (which resolves both email IDs and 10-digit mobile numbers server-side) and Supabase Auth cookie sessions.
// After signing in, the person's memberships (which restaurants they work for, and as what) are read under row-level security.
import { isSyntheticAuthEmail } from '@/lib/credentials';
import { supabase } from '@/lib/supabase/client';
import type { Membership, SignInFailure, SignInResult, StaffRole, StaffSession } from './types';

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

function mapLoginError(code: string | undefined): SignInFailure {
  if (code === 'rate-limited') return 'rate-limited';
  if (code === 'network') return 'network';
  if (code === 'invalid-credentials') return 'invalid-credentials';
  return 'unknown';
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

  let response: Response;
  try {
    response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: identifier.trim(), password }),
      credentials: 'same-origin',
    });
  } catch {
    return { ok: false, reason: 'network' };
  }
  const json = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!response.ok || !json?.ok) {
    return { ok: false, reason: mapLoginError(json?.error) };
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

/** Who is signed in on this device, or null. Reads the demo session first, then the Supabase session. */
export async function getStaffSession(): Promise<StaffSession | null> {
  try {
    const demo = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (demo && demoLoginEnabled()) {
      const parsed = JSON.parse(demo) as StaffSession;
      return { ...parsed, loginId: parsed.loginId ?? parsed.email, mobile: parsed.mobile ?? null };
    }
  } catch {
    /* ignore a corrupt demo session */
  }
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
  await supabase.auth.signOut();
}
