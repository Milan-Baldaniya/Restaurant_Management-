// When the server must NOT render the guest menu itself and the page keeps the client path (the entry page, then the menu loading in the browser):
//   ?menu=v1   the old menu (an explicit rollback choice, drawn only by the client's version switch)
//   ?ssr=0     the escape hatch: any guest can force the client path for one visit
// The demo restaurants (served from in-memory data, no database) and the flag itself are decided by `renderGuestMenu`. PURE: no imports, so the unit tests run it in node.

export type SearchParams = Record<string, string | string[] | undefined>;

/** The first value of a query parameter (`?a=1&a=2` is "1"), or undefined. */
export const firstParam = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value);

export type OptOutReason = 'menu-v1' | 'ssr-0';

/** Why this visit keeps the client path, or null when the server may render the menu. */
export function ssrOptOut(searchParams: SearchParams): OptOutReason | null {
  if (firstParam(searchParams.ssr) === '0') return 'ssr-0';
  if (firstParam(searchParams.menu) === 'v1') return 'menu-v1';
  return null;
}
