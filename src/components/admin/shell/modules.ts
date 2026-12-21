// The catalogue of back-office screens ("modules"). A module is built code, so its address and icon are fixed here; which restaurant has
// which module, in what order and under what name is data, read from the database (restaurant_modules) by useAdminModules.
import type { LocalizedText } from '@/i18n/types';
import type { ModuleConfig, ModuleKey } from '@/lib/services/types';

export const MODULE_CATALOG: Record<ModuleKey, { href: string; icon: string }> = {
  overview: { href: '/admin', icon: 'dashboard' },
  orders: { href: '/admin/orders', icon: 'receipt_long' },
  invoices: { href: '/admin/invoices', icon: 'receipt' },
  menu: { href: '/admin/menu', icon: 'restaurant_menu' },
  offers: { href: '/admin/offers', icon: 'sell' },
  reviews: { href: '/admin/reviews', icon: 'reviews' },
  tables: { href: '/admin/tables', icon: 'table_restaurant' },
  staff: { href: '/admin/staff', icon: 'group' },
  activity: { href: '/admin/activity', icon: 'history' },
  settings: { href: '/admin/settings', icon: 'settings' },
  kitchen: { href: '/kitchen', icon: 'skillet' },
};

export const STANDARD_ORDER = Object.keys(MODULE_CATALOG) as ModuleKey[];

/** Every module on, standard order and names: what a restaurant gets when the list cannot be read. */
export const STANDARD_MODULES: ModuleConfig[] = STANDARD_ORDER.map((key, index) => ({ key, isEnabled: true, sortOrder: index + 1, label: {} }));

/** Which module a back-office address belongs to; `null` for pages that are not a module (such as choosing a password). */
export function moduleForPath(pathname: string): ModuleKey | null {
  if (pathname === '/admin') return 'overview';
  const match = (Object.entries(MODULE_CATALOG) as [ModuleKey, { href: string }][]).find(([key, m]) => key !== 'overview' && key !== 'kitchen' && (pathname === m.href || pathname.startsWith(`${m.href}/`)));
  return match ? match[0] : null;
}

/** The restaurant's own name for a module in this language, or `null` to use the standard translated name. */
export function customLabel(label: LocalizedText, locale: keyof LocalizedText): string | null {
  const value = label[locale]?.trim();
  return value ? value : null;
}
