import type { Services } from './types';

// ── The demo services, loaded on demand ────────────────────────────────────────────────────────────────────────────────────
// The demo restaurants (`/r/demo`, and `/r/demo-menu`, the Free plan's menu-only page) are served from deterministic in-memory data, so
// every screen can be reviewed, tested and demoed without a database. That data (a menu, 40 seeded orders, staff, invoices: ~100 KB of
// script) is only needed when someone opens a demo, so the live app does not download it: `getServices('demo')` returns a facade with the
// same shape whose methods load `./mock` the first time one is called. The facade is built from SHAPE below, which `tsc` holds to the
// `Services` interface (a method added there and missing here does not compile) and tests/unit/services-facade.test.mjs holds to the real
// mock (a method added to the mock and missing here fails the test).

type MethodKind = 'async' | 'sync';
/** The shape of a service group: every method says whether it returns a promise (`async`) or a value, the unsubscribe function (`sync`). */
type Shape<T> = { [K in keyof T]-?: NonNullable<T[K]> extends (...args: never[]) => unknown ? MethodKind : Shape<NonNullable<T[K]>> };

export const SERVICES_SHAPE: Shape<Omit<Services, 'capabilities'>> = {
  menu: { resolveEntry: 'async', getMenu: 'async', getOffers: 'async' },
  orders: { placeOrder: 'async', getOrder: 'async', listOrders: 'async', watchOrders: 'sync' },
  waiter: { call: 'async' },
  reviews: { submit: 'async', markOpenedGoogle: 'async', markPostedGoogle: 'async' },
  kitchen: { watch: 'sync', setStatus: 'async', setHold: 'async', toggleChecked: 'async', acknowledgeWaiter: 'async' },
  admin: {
    invoices: { search: 'async', issue: 'async', forOrder: 'async', cancel: 'async' },
    modules: { list: 'async' },
    overview: 'async',
    menu: {
      list: 'async', saveCategory: 'async', deleteCategory: 'async', saveItem: 'async', deleteItem: 'async', reorderCategories: 'async', reorderItems: 'async',
      bulkUpdate: 'async', bulkDelete: 'async', importRows: 'async',
    },
    translation: { status: 'async', fillMissing: 'async' },
    orders: { search: 'async' },
    audit: { list: 'async' },
    offers: { list: 'async', save: 'async', delete: 'async' },
    reviews: { list: 'async', save: 'async', delete: 'async' },
    tables: { list: 'async', add: 'async', delete: 'async', setActive: 'async', rotate: 'async', setLabel: 'async' },
    staff: { list: 'async', invite: 'async', resetPassword: 'async', setRole: 'async', setActive: 'async' },
    settings: { get: 'async', save: 'async' },
  },
};

type Callable = (...args: unknown[]) => unknown;
type Group = { [name: string]: Callable | Group };

let mockPromise: Promise<Services> | null = null;
/** The demo services once they have arrived: from then on a call goes straight to them, in the same tick as the click that made it (see lazyMethod). */
let loadedMock: Services | null = null;
/** The one load of the demo services; every method shares it. A failed load is forgotten so the next call tries again. */
function loadMock(): Promise<Services> {
  mockPromise ??= import('./mock').then(
    (m) => {
      loadedMock = m.mockServices;
      return m.mockServices;
    },
    (error: unknown) => {
      mockPromise = null;
      throw error;
    },
  );
  return mockPromise;
}

function targetOf(mock: Services, path: string[]): { fn: Callable; owner: unknown } {
  let owner: unknown = mock;
  for (const key of path.slice(0, -1)) owner = (owner as Record<string, unknown>)[key];
  return { fn: (owner as Record<string, Callable>)[path[path.length - 1]], owner };
}

function lazyMethod(path: string[], kind: MethodKind): Callable {
  if (kind === 'async') {
    return (...args) => {
      // Already loaded: call at once, NOT after an await. The demo then changes its data inside the same event handler that asked (a tick on a checklist, a status
      // button), exactly as the in-memory services did before they were loaded on demand, so the screen updates in that event and not a frame later.
      if (loadedMock) {
        try {
          const { fn, owner } = targetOf(loadedMock, path);
          return Promise.resolve(fn.apply(owner, args));
        } catch (error) {
          return Promise.reject(error);
        }
      }
      return loadMock().then((mock) => {
        const { fn, owner } = targetOf(mock, path);
        return fn.apply(owner, args);
      });
    };
  }
  // A subscription answers at once with its unsubscribe function, so it cannot wait for the load: it starts after it, and a cancel that comes
  // first (a screen that unmounted before the demo code arrived) means it never starts.
  return (...args) => {
    let cancelled = false;
    let stop: unknown;
    void loadMock().then(
      (mock) => {
        if (cancelled) return;
        const { fn, owner } = targetOf(mock, path);
        stop = fn.apply(owner, args);
      },
      () => {
        /* the demo code could not be loaded: the subscription never fires, as if the demo had nothing to report */
      },
    );
    return () => {
      cancelled = true;
      if (typeof stop === 'function') (stop as () => void)();
    };
  };
}

function lazyGroup(shape: object, path: string[]): Group {
  const group: Group = {};
  for (const [name, entry] of Object.entries(shape)) {
    group[name] = typeof entry === 'string' ? lazyMethod([...path, name], entry as MethodKind) : lazyGroup(entry as object, [...path, name]);
  }
  return group;
}

/** What the demo's own services can do: the same constants as `mockServices.capabilities` (a unit test holds them equal). */
const DEMO_CAPABILITIES: Services['capabilities'] = { specialInstructions: true, promoCodes: true, waiterCalls: true, anonymousOrders: true };

export const demoServices: Services = { ...(lazyGroup(SERVICES_SHAPE, []) as unknown as Omit<Services, 'capabilities'>), capabilities: DEMO_CAPABILITIES };
