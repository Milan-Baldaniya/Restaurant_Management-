// Every namespace of the dictionary and how to load each of its three languages on demand. Nothing here is read at start-up: a page's own
// surface module (./surfaces/*) carries the English it needs statically and fetches hi / gu as one chunk; this table is the fallback for a
// namespace that surface did not name (the first use fetches it) and the source for the server's `getSurfaceMessages`.
// scripts/i18n-surfaces.mjs --check fails when this table and the folders in ./messages/ns disagree.
import type { Namespace } from './messages/types';
import type { Locale } from './types';

/** A namespace's strings: nested objects ending in strings. */
export interface Tree {
  [key: string]: string | Tree;
}
export type TreeModule = { default: Tree };

export const CATALOG: Record<Namespace, Record<Locale, () => Promise<TreeModule>>> = {
  common: {
    en: () => import('./messages/ns/common/en'),
    hi: () => import('./messages/ns/common/hi'),
    gu: () => import('./messages/ns/common/gu'),
  },
  theme: {
    en: () => import('./messages/ns/theme/en'),
    hi: () => import('./messages/ns/theme/hi'),
    gu: () => import('./messages/ns/theme/gu'),
  },
  dietary: {
    en: () => import('./messages/ns/dietary/en'),
    hi: () => import('./messages/ns/dietary/hi'),
    gu: () => import('./messages/ns/dietary/gu'),
  },
  ticket: {
    en: () => import('./messages/ns/ticket/en'),
    hi: () => import('./messages/ns/ticket/hi'),
    gu: () => import('./messages/ns/ticket/gu'),
  },
  hub: {
    en: () => import('./messages/ns/hub/en'),
    hi: () => import('./messages/ns/hub/hi'),
    gu: () => import('./messages/ns/hub/gu'),
  },
  signIn: {
    en: () => import('./messages/ns/signIn/en'),
    hi: () => import('./messages/ns/signIn/hi'),
    gu: () => import('./messages/ns/signIn/gu'),
  },
  entry: {
    en: () => import('./messages/ns/entry/en'),
    hi: () => import('./messages/ns/entry/hi'),
    gu: () => import('./messages/ns/entry/gu'),
  },
  customer: {
    en: () => import('./messages/ns/customer/en'),
    hi: () => import('./messages/ns/customer/hi'),
    gu: () => import('./messages/ns/customer/gu'),
  },
  menu: {
    en: () => import('./messages/ns/menu/en'),
    hi: () => import('./messages/ns/menu/hi'),
    gu: () => import('./messages/ns/menu/gu'),
  },
  cart: {
    en: () => import('./messages/ns/cart/en'),
    hi: () => import('./messages/ns/cart/hi'),
    gu: () => import('./messages/ns/cart/gu'),
  },
  order: {
    en: () => import('./messages/ns/order/en'),
    hi: () => import('./messages/ns/order/hi'),
    gu: () => import('./messages/ns/order/gu'),
  },
  orders: {
    en: () => import('./messages/ns/orders/en'),
    hi: () => import('./messages/ns/orders/hi'),
    gu: () => import('./messages/ns/orders/gu'),
  },
  waiter: {
    en: () => import('./messages/ns/waiter/en'),
    hi: () => import('./messages/ns/waiter/hi'),
    gu: () => import('./messages/ns/waiter/gu'),
  },
  kds: {
    en: () => import('./messages/ns/kds/en'),
    hi: () => import('./messages/ns/kds/hi'),
    gu: () => import('./messages/ns/kds/gu'),
  },
  adminShell: {
    en: () => import('./messages/ns/adminShell/en'),
    hi: () => import('./messages/ns/adminShell/hi'),
    gu: () => import('./messages/ns/adminShell/gu'),
  },
  adminCatalog: {
    en: () => import('./messages/ns/adminCatalog/en'),
    hi: () => import('./messages/ns/adminCatalog/hi'),
    gu: () => import('./messages/ns/adminCatalog/gu'),
  },
  adminVenue: {
    en: () => import('./messages/ns/adminVenue/en'),
    hi: () => import('./messages/ns/adminVenue/hi'),
    gu: () => import('./messages/ns/adminVenue/gu'),
  },
  adminOrders: {
    en: () => import('./messages/ns/adminOrders/en'),
    hi: () => import('./messages/ns/adminOrders/hi'),
    gu: () => import('./messages/ns/adminOrders/gu'),
  },
  adminInvoices: {
    en: () => import('./messages/ns/adminInvoices/en'),
    hi: () => import('./messages/ns/adminInvoices/hi'),
    gu: () => import('./messages/ns/adminInvoices/gu'),
  },
  adminReviews: {
    en: () => import('./messages/ns/adminReviews/en'),
    hi: () => import('./messages/ns/adminReviews/hi'),
    gu: () => import('./messages/ns/adminReviews/gu'),
  },
  guestReview: {
    en: () => import('./messages/ns/guestReview/en'),
    hi: () => import('./messages/ns/guestReview/hi'),
    gu: () => import('./messages/ns/guestReview/gu'),
  },
  guestPortal: {
    en: () => import('./messages/ns/guestPortal/en'),
    hi: () => import('./messages/ns/guestPortal/hi'),
    gu: () => import('./messages/ns/guestPortal/gu'),
  },
  guestMenuV2: {
    en: () => import('./messages/ns/guestMenuV2/en'),
    hi: () => import('./messages/ns/guestMenuV2/hi'),
    gu: () => import('./messages/ns/guestMenuV2/gu'),
  },
  guestDishSheet: {
    en: () => import('./messages/ns/guestDishSheet/en'),
    hi: () => import('./messages/ns/guestDishSheet/hi'),
    gu: () => import('./messages/ns/guestDishSheet/gu'),
  },
  adminLibrary: {
    en: () => import('./messages/ns/adminLibrary/en'),
    hi: () => import('./messages/ns/adminLibrary/hi'),
    gu: () => import('./messages/ns/adminLibrary/gu'),
  },
  platform: {
    en: () => import('./messages/ns/platform/en'),
    hi: () => import('./messages/ns/platform/hi'),
    gu: () => import('./messages/ns/platform/gu'),
  },
  account: {
    en: () => import('./messages/ns/account/en'),
    hi: () => import('./messages/ns/account/hi'),
    gu: () => import('./messages/ns/account/gu'),
  },
  credentials: {
    en: () => import('./messages/ns/credentials/en'),
    hi: () => import('./messages/ns/credentials/hi'),
    gu: () => import('./messages/ns/credentials/gu'),
  },
  notFound: {
    en: () => import('./messages/ns/notFound/en'),
    hi: () => import('./messages/ns/notFound/hi'),
    gu: () => import('./messages/ns/notFound/gu'),
  },
};
