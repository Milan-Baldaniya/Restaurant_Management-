// "Is this the same data?" for the guest menu's silent refresh: two copies of the menu (the one the server drew and the one the browser just fetched)
// that mean the same thing must not cause a re-render. Key order does not matter and an absent key equals one that is `undefined`. PURE.

export function isEqualJson(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!isEqualJson(a[i], b[i])) return false;
    return true;
  }
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of keys) {
    if (!isEqualJson(left[key], right[key])) return false;
  }
  return true;
}
