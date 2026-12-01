'use client';

import * as React from 'react';
import type { ModuleConfig } from '@/lib/services/types';
import { useStaff } from '@/components/staff/StaffProvider';
import { STANDARD_MODULES } from './modules';

// Remembered for the visit, so moving between screens never redraws the sidebar while it asks again.
const cache = new Map<string, ModuleConfig[]>();

/**
 * The screens this restaurant has, in order, from the database. `modules` is `null` only until the first answer (the sidebar shows
 * placeholders, never a standard list that might then shrink). If the answer cannot be read, the restaurant gets the standard list: the
 * database still refuses what it was not given, so nothing is exposed, and the person is not locked out by a bad connection.
 */
export function useAdminModules(): { modules: ModuleConfig[] | null; failed: boolean } {
  const { restaurant, services } = useStaff();
  const id = restaurant?.id ?? null;
  const [modules, setModules] = React.useState<ModuleConfig[] | null>(id ? (cache.get(id) ?? null) : null);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    if (!restaurant || !services?.admin) return;
    let cancelled = false;
    setModules(cache.get(restaurant.id) ?? null);
    services.admin.modules
      .list(restaurant)
      .then((list) => {
        if (cancelled) return;
        const sorted = [...list].sort((a, b) => a.sortOrder - b.sortOrder);
        cache.set(restaurant.id, sorted);
        setModules(sorted);
        setFailed(false);
      })
      .catch(() => {
        if (cancelled) return;
        setModules(STANDARD_MODULES);
        setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [restaurant, services]);

  return { modules, failed };
}
