// The restaurant's colours for the very first paint of a server-rendered guest menu. BRAND_FIRST_PAINT_CSS (design-system/theme/brand-css.ts) paints the app's own orange
// until the browser's theme code has run; a restaurant with another colour would flash orange in a page that now shows real content before any script has run.
//
// This is the same list of variables the browser applies (`seedCssVars`: the token CSS and the MUI palette; `menuThemeOf`: the `--menu-*` of the new menu), so the values
// the browser sets after hydration are the values already on the screen. Two differences from the brand rule, both on purpose:
//   - `!important`: the menu's root sets its own `--menu-*` inline (from the app's default colour while rendering on the server), and an inline declaration beats a rule
//     without it; the same is true of the colour the theme script writes on <html> in the moment between the shell and the page being hydrated.
//   - the gate is `:root:not([data-guest-seed])`, not `:not([data-theme])`: <html data-theme> is set when the app's shell hydrates, which can be a paint BEFORE the page does
//     (React hydrates each Suspense boundary after the shell). `data-guest-seed` is set by GuestBootstrap once the restaurant's colour is the app's colour.
// The dark rules follow the system setting (the default appearance); a guest who saved "light" on a dark phone sees the dark colours until the page has hydrated.
// Empty for a restaurant on the app's own orange (nothing to override). PURE and memoised per seed, so the HCT arithmetic runs once per colour per server process.
import { generateTheme } from '../../design-system/theme/hct.ts';
import { seedCssVars } from '../../design-system/theme/seed-vars.ts';
import { menuThemeOf } from '../../components/guest/v2/menu-theme.ts';

/** The orange of the Restonu logo, the app's default colour (the same value as BRAND_SEED in design-system/theme/seed-presets.ts, not imported so node can load this file). */
const APP_DEFAULT_SEED = '#F7761A';

const HEX = /^#[0-9a-fA-F]{6}$/;

/**
 * The colour the browser will really use for a restaurant's `brandSeed` (an invalid or missing one is the app default), upper-cased; null when it is the app default,
 * because the page's own first-paint rule already paints that.
 */
export function guestSeedOf(brandSeed: string | null | undefined): string | null {
  if (!brandSeed || !HEX.test(brandSeed)) return null;
  const seed = brandSeed.toUpperCase();
  return seed === APP_DEFAULT_SEED ? null : seed;
}

const GATE = ':root:not([data-guest-seed])';
const important = (pairs: Iterable<readonly [string, string]>) => Array.from(pairs, ([name, value]) => `${name}:${value}!important`).join(';');

const memo = new Map<string, string>();

/** The CSS text of the `<style>` for a restaurant colour, or '' when there is nothing to override. */
export function guestFirstPaintCss(brandSeed: string | null | undefined): string {
  const seed = guestSeedOf(brandSeed);
  if (seed === null) return '';
  const known = memo.get(seed);
  if (known !== undefined) return known;
  const scheme = generateTheme({ brandPrimaryHex: seed });
  const light = menuThemeOf(seed, false).vars;
  const dark = menuThemeOf(seed, true).vars;
  const css =
    `${GATE}{${important(seedCssVars(scheme.light))}}` +
    `${GATE} [data-testid="menu-v2"]{${important(Object.entries(light))}}` +
    `@media (prefers-color-scheme:dark){${GATE}{${important(seedCssVars(scheme.dark))}}${GATE} [data-testid="menu-v2"]{${important(Object.entries(dark))}}}`;
  memo.set(seed, css);
  return css;
}
