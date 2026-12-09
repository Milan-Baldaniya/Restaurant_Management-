// The colours of the new guest menu (docs/menu/guest-v2-spec.md, section 3): a cream ground with deep parts in the restaurant's own colour, all derived from its
// brand seed by `generateExtraTones` and handed to the page as CSS variables on its root, so the parts of the menu read `var(--menu-deep)` and never a hex. The
// pattern (a restrained Indian jaali-type lattice, the owner's approved exception to the rule against decoration) is an SVG built here from the derived colour
// and set as one more variable. PURE: seeds and a mode in, an object of CSS variables out (the unit tests run it with node's type stripping).
import { generateExtraTones, type ExtraTones } from '../../../design-system/theme/hct.ts';

/** The variables one menu root sets. */
export type MenuThemeVars = Record<`--menu-${string}`, string>;

/** The lattice tile: a diamond with a small ring in its middle, drawn in one line colour. `size` is the tile's side in pixels. */
export function jaaliSvg(lineColor: string, size = 28): string {
  const half = size / 2;
  const ring = size / 7;
  const stroke = encodeURIComponent(lineColor);
  return (
    `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 ${size} ${size}'>` +
    `<g fill='none' stroke='${stroke}' stroke-width='1'>` +
    `<path d='M${half} 1 L${size - 1} ${half} L${half} ${size - 1} L1 ${half} Z'/>` +
    `<circle cx='${half}' cy='${half}' r='${ring}'/>` +
    `</g></svg>`
  );
}

/** `url("data:image/svg+xml,...")` for a CSS `background-image`. */
export const jaaliUrl = (lineColor: string, size = 28): string => `url("data:image/svg+xml,${jaaliSvg(lineColor, size).replace(/"/g, "'")}")`;

/** The tones of one restaurant seed and one mode (see `ExtraTones` for what each is) and the CSS variables a menu root sets from them. */
export type MenuTheme = { tones: ExtraTones; vars: MenuThemeVars };

export function menuThemeOf(brandSeedHex: string, dark: boolean): MenuTheme {
  const tones = generateExtraTones({ brandPrimaryHex: brandSeedHex, dark });
  return {
    tones,
    vars: {
      '--menu-ground': tones.ground,
      '--menu-ground-raised': tones.groundRaised,
      '--menu-deep': tones.deep,
      '--menu-deep-raised': tones.deepRaised,
      '--menu-on-deep': tones.onDeep,
      '--menu-on-deep-muted': tones.onDeepMuted,
      '--menu-accent': tones.accent,
      '--menu-ink': tones.ink,
      '--menu-ink-muted': tones.inkMuted,
      '--menu-pattern': jaaliUrl(tones.pattern),
    },
  };
}

/** Just the variables. */
export const menuThemeVars = (brandSeedHex: string, dark: boolean): MenuThemeVars => menuThemeOf(brandSeedHex, dark).vars;
