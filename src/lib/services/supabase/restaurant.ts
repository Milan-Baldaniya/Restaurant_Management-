// A restaurant row (as a signed-in staff member reads it) turned into the app's RestaurantInfo / RestaurantSettings.
import type { Locale } from '@/i18n/types';
import type { RestaurantInfo, RestaurantSettings } from '../types';

export interface RestaurantRow {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  is_active: boolean;
  brand_seed: string | null;
  currency: string;
  tax_rate_bps: number;
  enabled_locales: string[];
  default_locale: string;
  timezone: string;
  require_table_token: boolean;
  plan: 'free' | 'pro';
  legal_name: string | null;
  gstin: string | null;
  address_line: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  fssai_number: string | null;
  invoice_prefix: string;
  google_review_url: string | null;
}

export const RESTAURANT_COLUMNS =
  'id, name, slug, logo_url, is_active, brand_seed, currency, tax_rate_bps, enabled_locales, default_locale, timezone, require_table_token, plan, legal_name, gstin, address_line, city, state, pincode, fssai_number, invoice_prefix, google_review_url';

export const toRestaurantFromRow = (r: RestaurantRow): RestaurantInfo => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  logoUrl: r.logo_url,
  currency: r.currency,
  taxRateBps: r.tax_rate_bps,
  defaultLocale: r.default_locale as Locale,
  enabledLocales: r.enabled_locales as Locale[],
  brandSeed: r.brand_seed,
  plan: r.plan,
  features: { ordering: r.plan === 'pro' },
  googleReviewUrl: r.google_review_url,
});

export const toSettings = (r: RestaurantRow): RestaurantSettings => ({
  name: r.name,
  slug: r.slug,
  logoUrl: r.logo_url,
  brandSeed: r.brand_seed,
  enabledLocales: r.enabled_locales as Locale[],
  defaultLocale: r.default_locale as Locale,
  currency: r.currency,
  taxRateBps: r.tax_rate_bps,
  timezone: r.timezone,
  requireTableToken: r.require_table_token,
  legalName: r.legal_name,
  gstin: r.gstin,
  addressLine: r.address_line,
  city: r.city,
  state: r.state,
  pincode: r.pincode,
  fssaiNumber: r.fssai_number,
  invoicePrefix: r.invoice_prefix,
  googleReviewUrl: r.google_review_url,
});
