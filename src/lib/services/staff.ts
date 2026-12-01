import { supabase } from '@/lib/supabase/client';
import { DEMO_SLUG, getServices } from './index';
import { RESTAURANT_COLUMNS, toRestaurantFromRow, type RestaurantRow } from './supabase/restaurant';
import type { RestaurantInfo, StaffSession } from './types';

/**
 * The restaurant a signed-in staff member is working in. The demo accounts belong to the demo restaurant; a live account belongs to
 * the restaurant its active membership names. Null when that cannot be read.
 */
export async function restaurantForStaff(session: StaffSession): Promise<RestaurantInfo | null> {
  if (session.isDemo) {
    const entry = await getServices(DEMO_SLUG).menu.resolveEntry(DEMO_SLUG, null);
    return entry.status === 'ok' ? entry.restaurant : null;
  }
  if (!session.restaurantId) return null;
  const { data } = await supabase.from('restaurants').select(RESTAURANT_COLUMNS).eq('id', session.restaurantId).maybeSingle();
  return data ? toRestaurantFromRow(data as RestaurantRow) : null;
}
