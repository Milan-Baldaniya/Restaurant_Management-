// Which restaurant slugs are the built-in demos. Kept apart from the demo data on purpose: the live app asks "is this a demo?" on every
// screen, and that question must not pull the demo's menu, orders and staff into the page (docs/perf, X1).
export const DEMO_SLUG = 'demo';
/** The demo of the Free plan's menu-only page. */
export const DEMO_MENU_SLUG = 'demo-menu';

export const isDemoSlug = (slug: string): boolean => slug === DEMO_SLUG || slug === DEMO_MENU_SLUG;
