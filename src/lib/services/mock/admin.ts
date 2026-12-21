// The demo restaurant's admin service, assembled from three parts. Each part lives in its own file.
import type { AdminService, ModuleConfig, ModuleKey } from '../types';
import { adminCatalog } from './admin-catalog';
import { adminInvoices } from './admin-invoices';
import { adminOrders } from './admin-orders';
import { adminReviews } from './reviews';
import { adminVenue } from './admin-venue';

const MODULE_ORDER: ModuleKey[] = ['overview', 'orders', 'invoices', 'menu', 'offers', 'reviews', 'tables', 'staff', 'activity', 'settings', 'kitchen'];

/** The demo restaurant has every module, under the standard names. */
const modules: AdminService['modules'] = {
  async list(): Promise<ModuleConfig[]> {
    return MODULE_ORDER.map((key, index) => ({ key, isEnabled: true, sortOrder: index + 1, label: {} }));
  },
};

/** The demo restaurant has no translation engine behind it: its owner writes every language, as before. */
const translation: AdminService['translation'] = {
  async status() {
    return { enabled: false, pending: 0, failed: 0 };
  },
  async fillMissing() {
    return { enabled: false, pending: 0, failed: 0 };
  },
};

export const mockAdmin: AdminService = { ...adminCatalog, ...adminVenue, ...adminOrders, ...adminInvoices, ...adminReviews, modules, translation };
