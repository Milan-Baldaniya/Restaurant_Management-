// The shape of the whole dictionary, taken from the English files. Type-only (`import type`): this file costs nothing at run time, it just lets
// `MessageKey` list every key of every namespace. A namespace is one folder in ./ns with an en.ts, hi.ts and gu.ts.
import type common from './ns/common/en';
import type theme from './ns/theme/en';
import type dietary from './ns/dietary/en';
import type ticket from './ns/ticket/en';
import type hub from './ns/hub/en';
import type signIn from './ns/signIn/en';
import type entry from './ns/entry/en';
import type customer from './ns/customer/en';
import type menu from './ns/menu/en';
import type cart from './ns/cart/en';
import type order from './ns/order/en';
import type orders from './ns/orders/en';
import type waiter from './ns/waiter/en';
import type kds from './ns/kds/en';
import type adminShell from './ns/adminShell/en';
import type adminCatalog from './ns/adminCatalog/en';
import type adminVenue from './ns/adminVenue/en';
import type adminOrders from './ns/adminOrders/en';
import type adminInvoices from './ns/adminInvoices/en';
import type adminReviews from './ns/adminReviews/en';
import type guestReview from './ns/guestReview/en';
import type guestPortal from './ns/guestPortal/en';
import type guestMenuV2 from './ns/guestMenuV2/en';
import type guestDishSheet from './ns/guestDishSheet/en';
import type adminLibrary from './ns/adminLibrary/en';
import type platform from './ns/platform/en';
import type account from './ns/account/en';
import type credentials from './ns/credentials/en';
import type notFound from './ns/notFound/en';

export interface Messages {
  common: typeof common;
  theme: typeof theme;
  dietary: typeof dietary;
  ticket: typeof ticket;
  hub: typeof hub;
  signIn: typeof signIn;
  entry: typeof entry;
  customer: typeof customer;
  menu: typeof menu;
  cart: typeof cart;
  order: typeof order;
  orders: typeof orders;
  waiter: typeof waiter;
  kds: typeof kds;
  adminShell: typeof adminShell;
  adminCatalog: typeof adminCatalog;
  adminVenue: typeof adminVenue;
  adminOrders: typeof adminOrders;
  adminInvoices: typeof adminInvoices;
  adminReviews: typeof adminReviews;
  guestReview: typeof guestReview;
  guestPortal: typeof guestPortal;
  guestMenuV2: typeof guestMenuV2;
  guestDishSheet: typeof guestDishSheet;
  adminLibrary: typeof adminLibrary;
  platform: typeof platform;
  account: typeof account;
  credentials: typeof credentials;
  notFound: typeof notFound;
}

/** The namespaces in the order of the original dictionary; ./catalog.ts holds the loader of each. */
export type Namespace = keyof Messages;
