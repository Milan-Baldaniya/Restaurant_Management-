// Thumbnails of the pictures in the `media` bucket (speed program, item G3; docs/perf/PROGRESS.md). A dish picture is stored once at up to 1200 px (Raju's seed: 900 px,
// 135 to 195 KB) but the guest menu draws it about 150 px wide, so every original has a SMALLER FILE OF THE SAME PICTURE next to it, made when the picture is uploaded
// (src/lib/media/make-thumb.ts, scripts/backfill-thumbs.mjs for what was there before). Supabase image transformations are a paid plan, so the derivative is a plain
// second object, named by a rule that needs no database column:
//
//   <storage>/media/<restaurantId>/dishes/<name>.webp          the original            ->  <name>.w480.webp   (480 px wide)
//   <storage>/media/<restaurantId>/dishes/<folder>/<name>.webp                          ->  <folder>/<name>.w480.webp
//   <storage>/media/<restaurantId>/library/<key>.webp                                   ->  <key>.w480.webp
//   <storage>/media/<restaurantId>/logo/<name>.webp                                     ->  <name>.w640.webp    (640 px wide: the logo is drawn up to about 290 px wide)
//
// Proportional resize only (never a crop), always WebP. PURE (no imports, no environment) so tests/unit/thumb.test.mjs runs it with node's type stripping, and the
// guest menu, the upload code and the backfill script share one rule.

/** What a derivative's name says about it: `.w480.webp` is the 480 px wide copy. */
const DERIVATIVE = /\.w\d{2,4}\.webp$/i;
/** The origin-relative part of a public media address, up to and including the bucket. */
const PUBLIC_MEDIA = /^https?:\/\/[^/?#]+\/storage\/v1\/object\/public\/media\//i;
/** `<restaurantId>/<folder>/<rest>.<ext>` as it sits in the bucket (the id is a UUID in live data; any one path segment is accepted so e2e tenants work too). */
const OBJECT = /^([^/?#]+)\/(dishes|library|logo|brand)\/([^?#]+)\.(webp|png|jpe?g)$/i;

/** Width, in pixels, of the derivative of a dish or library picture: it is drawn about 150 px wide, so 480 px serves screens up to about 2.5 pixels per CSS pixel. */
export const DISH_THUMB_WIDTH = 480;
/** Width, in pixels, of the derivative of a logo: the guest menu's sign draws it up to about 290 px wide (it was a 48 px round mark), so 640 px serves a 2x screen and most 3x ones. */
export const LOGO_THUMB_WIDTH = 640;

/** `brand` holds the logos the company put in when it onboarded a customer (`<restaurantId>/brand/logo.webp`); `logo` holds the ones an owner uploads in Settings. */
export type ThumbFolder = 'dishes' | 'library' | 'logo' | 'brand';

export const thumbWidthOfFolder = (folder: ThumbFolder): number => (folder === 'logo' || folder === 'brand' ? LOGO_THUMB_WIDTH : DISH_THUMB_WIDTH);

/** `a/b/name.webp` -> `a/b/name.w480.webp` (any extension of the original is dropped: a derivative is always WebP). */
export function withThumbSuffix(path: string, width: number): string {
  const dot = path.lastIndexOf('.');
  const slash = path.lastIndexOf('/');
  return `${dot > slash ? path.slice(0, dot) : path}.w${width}.webp`;
}

/** True for a path or address that is itself a derivative (`...w480.webp`): a derivative never gets a derivative of its own. */
export const isThumbPath = (pathOrUrl: string): boolean => DERIVATIVE.test(pathOrUrl.replace(/[?#].*$/, ''));

/**
 * The derivative of an ORIGINAL object of the `media` bucket, given its path inside the bucket (`<restaurantId>/dishes/<name>.webp`), or null when the object is not a
 * picture that gets one (another folder, an unknown extension, already a derivative). `width` is the derivative's width in pixels.
 */
export function thumbPathOf(bucketPath: string): { path: string; width: number } | null {
  const match = OBJECT.exec(bucketPath);
  if (!match || isThumbPath(bucketPath)) return null;
  const width = thumbWidthOfFolder(match[2].toLowerCase() as ThumbFolder);
  return { path: withThumbSuffix(bucketPath, width), width };
}

/**
 * The public address of the derivative of a picture's public address, or null for every other address (the in-app `/food-library/...` pictures, a picture hosted
 * elsewhere, a data URL, nothing). The query string and fragment of the original are carried over, so a cache-busting `?v=` on the original is on its derivative too.
 * A null answer means "use the picture as it is", which is also what the guest menu does when a derivative is missing (404): the original is the fallback.
 */
export function thumbOf(url: string | null | undefined): string | null {
  // A space or a comma would break the srcset made from it: such an address is used as it is.
  if (typeof url !== 'string' || /[\s,]/.test(url)) return null;
  const base = PUBLIC_MEDIA.exec(url);
  if (!base) return null;
  const rest = url.slice(base[0].length);
  const tail = /[?#].*$/.exec(rest)?.[0] ?? '';
  const found = thumbPathOf(rest.slice(0, rest.length - tail.length));
  return found ? `${url.slice(0, base[0].length)}${found.path}${tail}` : null;
}

/** The width in pixels a derivative's address says it has (`...w480.webp` -> 400), or null. */
export function thumbWidthOf(thumbUrl: string | null | undefined): number | null {
  const match = typeof thumbUrl === 'string' ? /\.w(\d{2,4})\.webp(?:[?#].*)?$/i.exec(thumbUrl) : null;
  return match ? Number(match[1]) : null;
}

/** The width an original is declared to have in a `srcset` (`900w`). Raju's seed pictures are 900 px; an upload is at most 1200; a library picture is 512. */
export const ORIGINAL_WIDTH_HINT = 900;

/** The `srcset` value that lets the browser choose between the derivative and the original by the screen's density: `<thumb> 480w, <original> 900w`. */
export const thumbSrcSet = (thumbUrl: string, originalUrl: string, thumbWidth: number = thumbWidthOf(thumbUrl) ?? DISH_THUMB_WIDTH): string =>
  `${thumbUrl} ${thumbWidth}w, ${originalUrl} ${Math.max(ORIGINAL_WIDTH_HINT, thumbWidth + 1)}w`;
