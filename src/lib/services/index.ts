import type { Services } from './types';
import { isDemoSlug } from '@/lib/demo/slugs';
import { demoServices } from './demo-facade';
import { supabaseServices } from './supabase';

export * from './types';
export { DEMO_MENU_SLUG, DEMO_SLUG } from '@/lib/demo/slugs';

/**
 * The demo restaurants are always served from deterministic in-memory data (loaded on first use); every other slug uses the live adapter.
 * The result is synchronous and stable: the same object for the same kind of restaurant on every call.
 */
export function getServices(slug: string): Services {
  return isDemoSlug(slug) ? demoServices : supabaseServices;
}

/**
 * Whether a guest must leave a name and mobile number before the menu. True while the restaurant's backend identifies a guest
 * by mobile number (today's live policies); false where orders can be anonymous (the demo, and every restaurant after Phase 3).
 */
export const guestDetailsRequired = (slug: string): boolean => !getServices(slug).capabilities.anonymousOrders;
