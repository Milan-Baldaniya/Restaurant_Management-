// Shared data for the Enterprise Console UI kit. Ported verbatim from the source's
// ui_kits/enterprise-console/{DataTableWorkspace,Shell,SettingsScreen}.jsx, where these were
// window globals (window.ROWS / window.STATUS / window.NAV). Values are unchanged.

export interface InvoiceRow {
  id: string;
  customer: string;
  status: InvoiceStatus;
  due: string;
  amount: number;
}

export type InvoiceStatus = 'Overdue' | 'Sent' | 'Paid' | 'Draft';

export const ROWS: InvoiceRow[] = [
  { id: '4821', customer: 'Northwind Traders', status: 'Overdue', due: '5 Aug 2026', amount: 12480.0 },
  { id: '4820', customer: 'Contoso Manufacturing', status: 'Sent', due: '19 Aug 2026', amount: 3960.5 },
  { id: '4819', customer: 'Fabrikam Logistics', status: 'Paid', due: '1 Aug 2026', amount: 27310.0 },
  { id: '4818', customer: 'Tailspin Freight', status: 'Draft', due: '—', amount: 890.0 },
  { id: '4817', customer: 'Adventure Works', status: 'Sent', due: '22 Aug 2026', amount: 15120.75 },
  { id: '4816', customer: 'Wide World Importers', status: 'Overdue', due: '29 Jul 2026', amount: 6240.0 },
  { id: '4815', customer: 'Proseware Group', status: 'Paid', due: '18 Jul 2026', amount: 41005.0 },
];

/** [container role, on-container role, Material Symbols ligature] per status. */
export const STATUS: Record<InvoiceStatus, [string, string, string]> = {
  Overdue: ['error-container', 'on-error-container', 'error'],
  Sent: ['info-container', 'on-info-container', 'send'],
  Paid: ['success-container', 'on-success-container', 'check_circle'],
  Draft: ['surface-container-highest', 'on-surface-variant', 'draft'],
};

export type KitPage = 'invoices' | 'records' | 'dashboard' | 'settings';

export const NAV: { value: KitPage; label: string; icon: string; badge?: number }[] = [
  { value: 'invoices', label: 'Invoices', icon: 'receipt_long', badge: 3 },
  { value: 'records', label: 'Records', icon: 'folder_open' },
  { value: 'dashboard', label: 'Dashboard', icon: 'monitoring' },
  { value: 'settings', label: 'Settings', icon: 'settings' },
];

export type SettingsSection = 'general' | 'notifications' | 'billing' | 'access';

export const SECTIONS: { value: SettingsSection; label: string; icon: string }[] = [
  { value: 'general', label: 'General', icon: 'tune' },
  { value: 'notifications', label: 'Notifications', icon: 'notifications' },
  { value: 'billing', label: 'Billing', icon: 'payments' },
  { value: 'access', label: 'Access', icon: 'lock' },
];

export const usd = (n: number): string => n.toLocaleString('en-US', { minimumFractionDigits: 2 });
export const initials = (name: string): string => name.split(' ').map((w) => w[0]).slice(0, 2).join('');
