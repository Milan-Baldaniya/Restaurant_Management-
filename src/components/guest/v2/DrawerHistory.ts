// The browser history of the dish drawer (docs/menu/CONTRACT-F.md, lane F2): opening a dish pushes one entry whose address carries `?dish=<id>` (every other part of the
// address is kept), so the browser's Back closes the drawer; closing it any other way takes that entry off again. These are the pure parts (addresses and the test
// of "is our entry still the top one"); the listeners live in DishSheet.tsx. PURE (the unit tests run it with node's type stripping).

/** The query parameter that names the open dish. */
export const DISH_PARAM = 'dish';

/** The key our entry's `history.state` carries (its value is the dish id), next to whatever the router keeps in there. */
export const HISTORY_MARK = 'rmDishDrawer';

const BASE = 'http://drawer.invalid';

const relative = (url: URL) => `${url.pathname}${url.search}${url.hash}`;

/** `href` (an absolute or a relative address) with `?dish=<id>`: the path, every other parameter and the hash are kept, an earlier `dish` is replaced. */
export function dishAddress(href: string, id: string): string {
  const url = new URL(href, BASE);
  url.searchParams.set(DISH_PARAM, id);
  return relative(url);
}

/** `href` without the `dish` parameter (everything else kept). */
export function withoutDish(href: string): string {
  const url = new URL(href, BASE);
  url.searchParams.delete(DISH_PARAM);
  return relative(url);
}

/** The dish an address names, or null. */
export function dishInAddress(href: string): string | null {
  return new URL(href, BASE).searchParams.get(DISH_PARAM);
}

/** The state to push for a dish: our mark only (Next.js copies its own keys into a state that has none of them). */
export const entryState = (id: string): Record<string, string> => ({ [HISTORY_MARK]: id });

/** Whether the entry the browser is on is the one the drawer pushed for `id`: only then may the drawer take it off with `history.back()`. */
export function entryIsTop(state: unknown, id: string): boolean {
  return typeof state === 'object' && state !== null && (state as Record<string, unknown>)[HISTORY_MARK] === id;
}
