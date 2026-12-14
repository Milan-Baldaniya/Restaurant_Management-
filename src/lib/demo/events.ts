// How the screens hear that the demo restaurant's data changed (in this tab through a window event, in other tabs through the browser's
// `storage` event). Neutral on purpose: the back-office hooks subscribe for every restaurant, live ones included, and must not pull the
// demo database and its seed data into their chunk. The data itself lives in services/mock/db.ts and admin-invoices.ts, which fire these.
export const DEMO_DB_KEY = 'rm:v1:demo-db';
export const DEMO_DB_EVENT = 'rm:demo-db-changed';
export const DEMO_INVOICES_KEY = 'rm:v1:demo-invoices';
export const DEMO_INVOICES_EVENT = 'rm:demo-invoices-changed';

function subscribe(event: string, key: string, onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === key || e.key === null) onChange();
  };
  window.addEventListener(event, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(event, onChange);
    window.removeEventListener('storage', onStorage);
  };
}

/** Fires for changes to the demo database made in this tab and in other tabs of the same browser. */
export const subscribeDb = (onChange: () => void): (() => void) => subscribe(DEMO_DB_EVENT, DEMO_DB_KEY, onChange);

/** Fires when a demo invoice is issued or cancelled in this tab or in another tab of the same browser. */
export const subscribeInvoices = (onChange: () => void): (() => void) => subscribe(DEMO_INVOICES_EVENT, DEMO_INVOICES_KEY, onChange);
