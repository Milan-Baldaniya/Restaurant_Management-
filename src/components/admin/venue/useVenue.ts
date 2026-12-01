'use client';

import * as React from 'react';
import { subscribeDb } from '@/lib/services/mock/db';
import type { AdminService, RestaurantInfo, StaffSession } from '@/lib/services/types';
import { useStaff } from '@/components/staff/StaffProvider';

/** The signed-in person, the restaurant and its admin service. The admin layout only renders pages when the service exists. */
export function useVenue(): { session: StaffSession; restaurant: RestaurantInfo; admin: AdminService } {
  const { session, restaurant, services } = useStaff();
  const admin = services?.admin;
  if (!restaurant || !admin) throw new Error('The admin service is not available for this restaurant');
  return { session, restaurant, admin };
}

export interface Resource<T> {
  data: T | null;
  failed: boolean;
  reload: () => void;
  /** Replaces the data with what a change returned, and drops any older load still on its way. */
  set: (next: T) => void;
}

/**
 * Loads data from the admin service and keeps it fresh: it reloads when the demo database changes (a guest orders in another
 * tab, the kitchen moves a ticket) and, with `pollMs`, on a timer for things that change with the clock.
 */
export function useResource<T>(load: () => Promise<T>, { live = true, pollMs }: { live?: boolean; pollMs?: number } = {}): Resource<T> {
  const loadRef = React.useRef(load);
  loadRef.current = load;
  const latest = React.useRef(0);
  const [state, setState] = React.useState<{ data: T | null; failed: boolean }>({ data: null, failed: false });

  const reload = React.useCallback(() => {
    const ticket = ++latest.current;
    loadRef
      .current()
      .then((data) => {
        if (ticket === latest.current) setState({ data, failed: false });
      })
      .catch(() => {
        if (ticket === latest.current) setState((s) => ({ ...s, failed: true }));
      });
  }, []);

  const set = React.useCallback((next: T) => {
    latest.current++;
    setState({ data: next, failed: false });
  }, []);

  React.useEffect(() => {
    reload();
    const off = live ? subscribeDb(reload) : undefined;
    const timer = pollMs ? window.setInterval(reload, pollMs) : undefined;
    return () => {
      off?.();
      if (timer) window.clearInterval(timer);
    };
  }, [reload, live, pollMs]);

  return { data: state.data, failed: state.failed, reload, set };
}
