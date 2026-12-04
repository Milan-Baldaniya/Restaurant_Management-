// The brand colour for the very first paint. The page's static CSS (tokens/colors.css and the MUI stylesheet) carries the Material 3 kit's
// purple, and the brand colour is only applied by script once the page has loaded: without this, every page would flash purple first.
// This is the same brand scheme (light), as one rule that applies only until the script has set `data-theme` on <html>, after which the
// script's own values take over (they are the same list, see seed-vars.ts). Computed once, when the server starts.
import { generateTheme } from './hct';
import { BRAND_SEED } from './seed-presets';
import { seedCssVars } from './seed-vars';

export const BRAND_FIRST_PAINT_CSS = `:root:not([data-theme]){${seedCssVars(generateTheme({ brandPrimaryHex: BRAND_SEED }).light)
  .map(([name, value]) => `${name}:${value}`)
  .join(';')}}`;
