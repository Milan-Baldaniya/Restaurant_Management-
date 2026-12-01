'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale } from '@/i18n';
import { getStaffSession, setActiveRestaurant, signOutStaff } from '@/lib/services/auth';
import { getServices } from '@/lib/services';
import { restaurantForStaff } from '@/lib/services/staff';
import type { RestaurantInfo, Services, StaffRole, StaffSession } from '@/lib/services/types';
import { staffLanding } from '@/lib/staff-routes';
import { FoodLoader } from '@/components/ui/FoodLoader';

interface StaffContextValue {
  session: StaffSession;
  /** The restaurant this account works for; null when a live account is not linked to one. */
  restaurant: RestaurantInfo | null;
  /** The service layer for that restaurant (the demo's built-in data, or the live adapter). */
  services: Services | null;
  signOut: () => Promise<void>;
  /** Moves a person who works for several restaurants to another one. The staff screens reload for it. */
  switchRestaurant: (restaurantId: string) => void;
}

const StaffContext = React.createContext<StaffContextValue | null>(null);

/**
 * The page-level half of the staff guard. The server's route guard (middleware) has already refused anyone with no sign-in; this
 * decides which area a signed-in person belongs in (a cook opening /admin is sent to the kitchen) and loads their restaurant.
 * What a person may actually READ or CHANGE is decided by the database's row-level security, never by this component.
 */
export function StaffProvider({ roles, children }: { roles: StaffRole[]; children: React.ReactNode }) {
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

export function useStaff(): StaffContextValue {
  const ctx = React.useContext(StaffContext);
  if (!ctx) throw new Error('useStaff must be used inside <StaffProvider>');
  return ctx;
}
