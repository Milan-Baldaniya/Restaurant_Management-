import type { Services } from './types';
import { isDemoSlug, mockServices } from './mock';
import { supabaseServices } from './supabase';

export * from './types';
export { DEMO_MENU_SLUG, DEMO_SLUG } from './mock';

/**
 * The demo restaurants (`/r/demo`, and `/r/demo-menu`, the Free plan's menu-only page) are always served from deterministic
 * in-memory data, so every screen can be reviewed, tested and demoed without a database. Every other slug uses the live adapter.
 */
export function getServices(slug: string): Services {
  return isDemoSlug(slug) ? mockServices : supabaseServices;
}

/**
 * Whether a guest must leave a name and mobile number before the menu. True while the restaurant's backend identifies a guest
 * by mobile number (today's live policies); false where orders can be anonymous (the demo, and every restaurant after Phase 3).
 */
export const guestDetailsRequired = (slug: string): boolean => !getServices(slug).capabilities.anonymousOrders;
