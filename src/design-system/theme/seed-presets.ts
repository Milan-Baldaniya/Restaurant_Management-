// Brand seed presets for the Enterprise M3 Design System theme switcher and the restaurant settings screen.
// Input seeds for the universal HCT generator (src/design-system/theme/hct.ts).
//
// The generator reads only the HUE of a seed (the tonal-spot scheme fixes the chroma), so what tells two presets apart is their hue,
// and a grey, black or white seed has no hue to give: it makes a washed-out, unbranded theme. Every preset here is a real hue,
// spread round the wheel so no two look alike, and `scripts/check-presets.mjs` proves each passes WCAG AA text contrast in light and dark.
// Run it after adding or changing a preset.

export interface SeedPreset {
  /** Stable key: the settings screen looks the translated name up with it. */
  id: string;
  /** English name, for places that are not translated (the design-system switcher). */
  name: string;
  hex: string;
}

/**
 * The baseline of the static token CSS (tokens/colors.css, theme/m3-scheme-tokens.js): the Material 3 kit's own purple. The design-system
 * documentation shows it. It is NOT the product's default colour: that is BRAND_SEED.
 */
export const DEFAULT_SEED = '#6750A4';

/**
 * The product's own colour: the orange of the Restonu logo (sampled from the artwork, brand/source/restonu-icon.png). It is the default of
 * every restaurant that has not chosen a colour and of the company portal. Unlike every other seed it is built with the "content" scheme
 * (see hct.ts), which keeps THIS orange as the primary container and tints the surfaces warm cream, instead of reading only its hue.
 */
export const BRAND_SEED = '#F7761A';

// Pure black is not a hue, so it cannot make a tonal-spot theme; as a seed it means "black and white" and the generator builds the
// monochrome scheme instead (no chroma at all: black, white and greys, with the error colours kept). It is not one of SEED_PRESETS:
// the restaurant list is for brand hues, and scripts/check-presets.mjs checks this one on its own.
export const MONOCHROME_SEED = '#000000';

export const SEED_PRESETS: SeedPreset[] = [
  { id: 'brand', name: 'Restonu orange (default)', hex: BRAND_SEED },
  { id: 'purple', name: 'Purple', hex: '#6750A4' },
  { id: 'crimson', name: 'Chilli red', hex: '#C62828' },
  { id: 'saffron', name: 'Saffron', hex: '#D95D24' },
  { id: 'cocoa', name: 'Cocoa brown', hex: '#713F13' },
  { id: 'turmeric', name: 'Turmeric', hex: '#FFD600' },
  { id: 'olive', name: 'Olive', hex: '#7A7C00' },
  { id: 'leaf', name: 'Leaf green', hex: '#40871A' },
  { id: 'emerald', name: 'Emerald', hex: '#0B6E4F' },
  { id: 'teal', name: 'Teal', hex: '#00857E' },
  { id: 'lagoon', name: 'Lagoon', hex: '#008394' },
  { id: 'ocean', name: 'Ocean blue', hex: '#007FB4' },
  { id: 'indigo', name: 'Indigo', hex: '#4470E3' },
  { id: 'plum', name: 'Plum', hex: '#A057C7' },
  { id: 'magenta', name: 'Magenta', hex: '#B74FA7' },
  { id: 'rose', name: 'Rose', hex: '#C44B83' },
];

export const isSeedHex = (v: string | null | undefined): v is string =>
  !!v && /^#[0-9a-fA-F]{6}$/.test(v);
