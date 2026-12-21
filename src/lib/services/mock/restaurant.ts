import type { RestaurantInfo } from '../types';
import { DEMO_MENU_RESTAURANT, DEMO_MENU_SLUG, DEMO_RESTAURANT } from './demo-data';
import { readDb } from './db';

/**
 * The demo restaurant as its admin has configured it (name, logo, colour, languages, currency, GST). The menu-only demo
 * (`demo-menu`, the Free plan) keeps its own identity and plan; only what it sells (languages, currency, GST) follows the settings.
 */
export function getDemoRestaurant(slug: string = DEMO_RESTAURANT.slug): RestaurantInfo {
  const s = readDb().settings;
  if (slug === DEMO_MENU_SLUG) {
    return { ...DEMO_MENU_RESTAURANT, enabledLocales: s.enabledLocales, defaultLocale: s.defaultLocale, currency: s.currency, taxRateBps: s.taxRateBps, googleReviewUrl: s.googleReviewUrl };
  }
  return {
    ...DEMO_RESTAURANT,
    name: s.name,
    logoUrl: s.logoUrl,
    brandSeed: s.brandSeed,
    enabledLocales: s.enabledLocales,
    defaultLocale: s.defaultLocale,
    currency: s.currency,
    taxRateBps: s.taxRateBps,
    // The demo is a full Pro restaurant; the free, menu-only experience is the demo-menu restaurant.
    plan: 'pro',
    features: { ordering: true, reviews: true },
    // The link the owner saved in Settings, so a change there reaches the guest menu of the demo too.
    googleReviewUrl: s.googleReviewUrl,
  };
}
