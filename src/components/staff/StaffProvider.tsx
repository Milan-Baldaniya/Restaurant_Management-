'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale } from '@/i18n';
import { FLAGS } from '@/lib/flags';
import { getStaffSession, refreshStaffBoot, setActiveRestaurant, signOutStaff, startStaffBoot, type BootUser, type StaffBoot } from '@/lib/services/auth';
import { getServices } from '@/lib/services';
import { restaurantForStaff } from '@/lib/services/staff';
import { supabase } from '@/lib/supabase/client';
import type { ModuleConfig, RestaurantInfo, Services, StaffRole, StaffSession } from '@/lib/services/types';
import { staffLanding } from '@/lib/staff-routes';
import { FoodLoader } from '@/components/ui/FoodLoader';
import { clearBootCopy } from './bootCache';

interface StaffContextValue {
  session: StaffSession;
  /** The restaurant this account works for; null when a live account is not linked to one. */
  restaurant: RestaurantInfo | null;
  /** The service layer for that restaurant (the demo's built-in data, or the live adapter). */
  services: Services | null;
  signOut: () => Promise<void>;
  /** Moves a person who works for several restaurants to another one. The staff screens reload for it. */
  switchRestaurant: (restaurantId: string) => void;
  /**
   * The restaurant's modules as the start-up query read them (STAFF_BOOT_CACHE, live accounts), in sidebar order. `null` means "not known
   * here": the flag is off, or this is the demo, so whoever needs the modules asks the service as before.
   */
  modules: ModuleConfig[] | null;
  /**
   * The restaurant's time zone as the start-up query read it, or `null` when it is not known here or may be out of date (the flag is off,
   * the demo, or the Settings screen has been open since it was read): the caller then asks the database, as it always did.
   */
  knownTimezone: () => string | null;
}

const StaffContext = React.createContext<StaffContextValue | null>(null);

const NO_TIMEZONE = () => null;

/**
 * The page-level half of the staff guard. The server's route guard (middleware) has already refused anyone with no sign-in; this
 * decides which area a signed-in person belongs in (a cook opening /admin is sent to the kitchen) and loads their restaurant.
 * What a person may actually READ or CHANGE is decided by the database's row-level security, never by this component.
 *
 * With the STAFF_BOOT_CACHE flag off (the default) every start works as it always did; with it on, see `BootedStaffProvider`.
 */
export function StaffProvider({ roles, children }: { roles: StaffRole[]; children: React.ReactNode }) {
  return FLAGS.STAFF_BOOT_CACHE ? <BootedStaffProvider roles={roles}>{children}</BootedStaffProvider> : <LegacyStaffProvider roles={roles}>{children}</LegacyStaffProvider>;
}

// ── Flag off: exactly the previous behaviour ─────────────────────────────────────────────────────────────────────────────

function LegacyStaffProvider({ roles, children }: { roles: StaffRole[]; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLocale();
  const [value, setValue] = React.useState<StaffContextValue | null>(null);
  const [version, setVersion] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const session = await getStaffSession();
      if (cancelled) return;
      if (!session || !session.role) return router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);
      if (!roles.includes(session.role)) return router.replace(staffLanding(session.role));

      const restaurant = await restaurantForStaff(session);
      if (cancelled) return;
      setValue({
        session,
        restaurant,
        services: restaurant ? getServices(restaurant.slug) : null,
        signOut: async () => {
          await signOutStaff();
          router.replace('/admin/login');
        },
        switchRestaurant: (restaurantId) => {
          setActiveRestaurant(session.userId, restaurantId);
          setValue(null);
          setVersion((n) => n + 1);
        },
        modules: null,
        knownTimezone: NO_TIMEZONE,
      });
    })();
    return () => {
      cancelled = true;
    };
    // The roles list is a literal at each call site; the guard runs once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, pathname, version]);

  if (!value) return <FoodLoader text={t('common.loading')} />;
  return <StaffContext.Provider value={value}>{children}</StaffContext.Provider>;
}

// ── Flag on: one query, once per mount, and a saved copy to start from ──────────────────────────────────────────────────

/** A start-up copy written this recently (by the sign-in that has just happened) is the answer: it is not asked about again. */
const FRESH_MS = 15_000;
/** A tab that was hidden and comes back after this long reads the start-up data again (a plan, a module or a name may have changed). */
const RECHECK_MS = 5 * 60_000;
const SETTINGS_PATH = '/admin/settings';

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * The new answer, but every part that did not change keeps the OBJECT it had: screens key their loading on the restaurant (an effect that
 * depends on it re-reads its page when it changes identity), so a start-up answer that confirms what was already shown must change nothing.
 */
function mergeBoot(prev: StaffBoot | null, next: StaffBoot): StaffBoot {
  if (!prev) return next;
  const merged: StaffBoot = {
    session: same(prev.session, next.session) ? prev.session : next.session,
    restaurant: same(prev.restaurant, next.restaurant) ? prev.restaurant : next.restaurant,
    modules: same(prev.modules, next.modules) ? prev.modules : next.modules,
    timezone: next.timezone,
  };
  const unchanged = merged.session === prev.session && merged.restaurant === prev.restaurant && merged.modules === prev.modules && merged.timezone === prev.timezone;
  return unchanged ? prev : merged;
}

/**
 * How a start-up answer is received: `ok` (this person may be on this screen), `login` (no role: nothing here is theirs) or `landing`
 * (a role that belongs on the other screen, e.g. a cook who opened the back office).
 */
const verdictOf = (boot: StaffBoot, roles: StaffRole[]) => (!boot.session.role ? 'login' : roles.includes(boot.session.role) ? 'ok' : 'landing');

/**
 * Starts the staff screens from ONE query (restaurant_users -> restaurants -> restaurant_modules, all under row-level security) that runs
 * once per mount, not once per navigation, and from a copy of its last answer kept in this browser (bootCache.ts): the shell is drawn at
 * once from the copy while the query asks again, and the existing loader shows exactly where it always did when there is no copy yet.
 *  - A person the database no longer knows as staff is sent to sign in (and the copy is dropped).
 *  - One request to the Auth server per start, off the critical path, notices a session that was revoked or a person who was deleted.
 *  - Signing out in another tab signs this one out (`onAuthStateChange`); another person signing in there starts this one over as them.
 *  - The data is read again after the Settings screen is left (it is the one screen that edits it) and when a tab comes back to the front
 *    after RECHECK_MS, so a name, plan or module that changed shows up without a reload.
 */
function BootedStaffProvider({ roles, children }: { roles: StaffRole[]; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLocale();
  const [boot, setBoot] = React.useState<StaffBoot | null>(null);
  const [version, setVersion] = React.useState(0);

  const pathRef = React.useRef(pathname);
  pathRef.current = pathname;
  const rolesRef = React.useRef(roles);
  rolesRef.current = roles;
  const bootRef = React.useRef<StaffBoot | null>(null);
  const userRef = React.useRef<BootUser | null>(null);
  const checkedAt = React.useRef(0);
  const leaving = React.useRef(false);
  const alive = React.useRef(true);
  // Once the Settings screen has been shown, the time zone read at start may be out of date until the data has been read again.
  const settingsDirty = React.useRef(false);
  if (pathname.startsWith(SETTINGS_PATH)) settingsDirty.current = true;

  React.useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const toLogin = React.useCallback(() => router.replace(`/admin/login?next=${encodeURIComponent(pathRef.current)}`), [router]);

  /** Takes a start-up answer: redirects where it says the person belongs, else shows it (the same object again when nothing changed). */
  const take = React.useCallback(
    (next: StaffBoot): boolean => {
      const verdict = verdictOf(next, rolesRef.current);
      if (verdict === 'login') {
        toLogin();
        return false;
      }
      if (verdict === 'landing') {
        router.replace(staffLanding(next.session.role));
        return false;
      }
      const merged = mergeBoot(bootRef.current, next);
      bootRef.current = merged;
      setBoot(merged);
      return true;
    },
    [router, toLogin],
  );

  // The start. Runs once per mount (and again after a restaurant switch or another person signing in), never per navigation.
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const start = await startStaffBoot();
      if (cancelled) return;
      if (start.kind === 'none') return toLogin();

      if (start.kind === 'demo') {
        const demo: StaffBoot = { session: start.session, restaurant: null, modules: null, timezone: null };
        if (verdictOf(demo, rolesRef.current) !== 'ok') return void take(demo);
        const restaurant = await restaurantForStaff(start.session);
        if (cancelled) return;
        userRef.current = null;
        take({ ...demo, restaurant });
        return;
      }

      userRef.current = start.user;
      // A copy whose role is not allowed here is not drawn (the person may have been moved since): wait for the fresh answer instead.
      const usable = start.cached && verdictOf(start.cached, rolesRef.current) === 'ok' ? start.cached : null;
      if (usable) take(usable);
      if (usable && start.cachedAt !== null && Date.now() - start.cachedAt < FRESH_MS) {
        checkedAt.current = start.cachedAt;
        return;
      }

      // One request to the Auth server, off the critical path: a session revoked since its token was issued, or a deleted person, ends here.
      void supabase.auth.getUser().then(
        ({ error }) => {
          if (cancelled || !error) return;
          const status = (error as { status?: number }).status;
          if (status === 401 || status === 403 || error.name === 'AuthSessionMissingError') {
            clearBootCopy();
            void supabase.auth.signOut({ scope: 'local' });
            toLogin();
          }
        },
        () => undefined,
      );

      const fresh = await refreshStaffBoot(start.user);
      if (cancelled) return;
      if (fresh === 'failed') {
        // A blip with a copy on screen changes nothing; with no copy this is what a failed start always was.
        if (!usable) toLogin();
        return;
      }
      if (fresh === null) return toLogin();
      checkedAt.current = Date.now();
      // Still on the Settings screen: it may save a new time zone at any moment, so the answer just read is not final for the screens after it.
      if (!pathRef.current.startsWith(SETTINGS_PATH)) settingsDirty.current = false;
      take(fresh);
    })();
    return () => {
      cancelled = true;
    };
  }, [version, take, toLogin]);

  /** Reads the start-up data again, quietly (nothing is shown while it runs; the screens change only if the answer differs). */
  const revalidate = React.useCallback(async () => {
    const user = userRef.current;
    if (!user) return;
    const fresh = await refreshStaffBoot(user);
    if (!alive.current || userRef.current !== user || fresh === 'failed') return;
    if (fresh === null) return toLogin();
    checkedAt.current = Date.now();
    // Still on the Settings screen: it may save a new time zone at any moment, so the answer just read is not final for the screens after it.
    if (!pathRef.current.startsWith(SETTINGS_PATH)) settingsDirty.current = false;
    take(fresh);
  }, [take, toLogin]);

  // Leaving the Settings screen: the restaurant's name, colour, languages or time zone may have just been saved.
  const previousPath = React.useRef(pathname);
  React.useEffect(() => {
    const before = previousPath.current;
    previousPath.current = pathname;
    if (before.startsWith(SETTINGS_PATH) && !pathname.startsWith(SETTINGS_PATH)) void revalidate();
  }, [pathname, revalidate]);

  // A tab that comes back to the front after a while.
  React.useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && userRef.current && checkedAt.current > 0 && Date.now() - checkedAt.current > RECHECK_MS) void revalidate();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [revalidate]);

  // Another tab: signing out there ends this session too; a different person signing in there means this tab must start over as them.
  React.useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const mine = userRef.current;
      if (leaving.current || !mine) return;
      if (event === 'SIGNED_OUT') {
        clearBootCopy();
        toLogin();
      } else if (session && session.user.id !== mine.id) {
        userRef.current = null;
        bootRef.current = null;
        setBoot(null);
        setVersion((n) => n + 1);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [toLogin]);

  const signOut = React.useCallback(async () => {
    leaving.current = true;
    await signOutStaff();
    router.replace('/admin/login');
  }, [router]);

  const switchRestaurant = React.useCallback((restaurantId: string) => {
    const userId = bootRef.current?.session.userId;
    if (!userId) return;
    setActiveRestaurant(userId, restaurantId);
    bootRef.current = null;
    setBoot(null);
    setVersion((n) => n + 1);
  }, []);

  const knownTimezone = React.useCallback(() => (settingsDirty.current ? null : (bootRef.current?.timezone ?? null)), []);

  const value = React.useMemo<StaffContextValue | null>(
    () =>
      boot
        ? {
            session: boot.session,
            restaurant: boot.restaurant,
            services: boot.restaurant ? getServices(boot.restaurant.slug) : null,
            signOut,
            switchRestaurant,
            modules: boot.modules,
            knownTimezone,
          }
        : null,
    [boot, signOut, switchRestaurant, knownTimezone],
  );

  if (!value) return <FoodLoader text={t('common.loading')} />;
  return <StaffContext.Provider value={value}>{children}</StaffContext.Provider>;
}

export function useStaff(): StaffContextValue {
  const ctx = React.useContext(StaffContext);
  if (!ctx) throw new Error('useStaff must be used inside <StaffProvider>');
  return ctx;
}
