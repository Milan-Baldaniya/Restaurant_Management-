// A restaurant's slug is the address guests scan: /r/<slug>. The database holds the same rules (platform_create_customer); checking
// them here lets the form say what is wrong while the person types, before anything is sent.
export const SLUG_MIN = 3;
export const SLUG_MAX = 40;
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const RESERVED = ['demo', 'demo-menu', 'admin', 'kitchen', 'api', 'auth', 'platform'];

export type SlugProblem = 'empty' | 'short' | 'long' | 'format' | 'reserved';

export function slugProblem(slug: string): SlugProblem | null {
  if (!slug) return 'empty';
  if (!SLUG_PATTERN.test(slug)) return 'format';
  if (slug.length < SLUG_MIN) return 'short';
  if (slug.length > SLUG_MAX) return 'long';
  if (RESERVED.includes(slug)) return 'reserved';
  return null;
}

/** "Spice Route Café" -> "spice-route-cafe": the name as a link, accents folded, anything else turned into one hyphen. */
export function suggestSlug(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, '');
}

/** What the person types in the slug field, held to the allowed alphabet as they go (a trailing hyphen is kept so "a-b" can be typed). */
export function cleanSlugInput(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '')
    .slice(0, SLUG_MAX);
}
