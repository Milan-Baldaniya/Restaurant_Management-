import {
  argbFromHex,
  hexFromArgb,
  Hct,
  SchemeTonalSpot,
  SchemeContent,
  SchemeMonochrome,
  MaterialDynamicColors,
  Contrast,
} from '@material/material-color-utilities';
// The same value as MONOCHROME_SEED in ./seed-presets (not imported: the scripts load this file as plain ESM, which wants file extensions).
const MONOCHROME_SEED = '#000000';
// The same value as BRAND_SEED in ./seed-presets (not imported, for the same reason): the orange of the Restonu logo.
const BRAND_SEED = '#F7761A';

export interface GeneratedScheme {
  hex: Record<string, string>;
  rgb: Record<string, string>;
}

export interface GeneratedTheme {
  light: GeneratedScheme;
  dark: GeneratedScheme;
  lightHighContrast: GeneratedScheme;
  darkHighContrast: GeneratedScheme;
}

export interface GenerateThemeOptions {
  brandPrimaryHex: string;
}

// Space-separated channels ("103 80 164"): what both Tailwind's rgb(var(--x-rgb) / <alpha-value>) and MUI's
// --md-palette-*-mainChannel consume. The comma form is invalid inside the modern rgb() syntax.
function hexToRgb(hex: string): string {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m ? `${parseInt(m[1], 16)} ${parseInt(m[2], 16)} ${parseInt(m[3], 16)}` : '0 0 0';
}

const COLOR_ROLES = [
  'primary',
  'onPrimary',
  'primaryContainer',
  'onPrimaryContainer',
  'secondary',
  'onSecondary',
  'secondaryContainer',
  'onSecondaryContainer',
  'tertiary',
  'onTertiary',
  'tertiaryContainer',
  'onTertiaryContainer',
  'error',
  'onError',
  'errorContainer',
  'onErrorContainer',
  'surface',
  'onSurface',
  'surfaceVariant',
  'onSurfaceVariant',
  'outline',
  'outlineVariant',
  'surfaceContainerLowest',
  'surfaceContainerLow',
  'surfaceContainer',
  'surfaceContainerHigh',
  'surfaceContainerHighest',
  'inverseSurface',
  'inverseOnSurface',
  'inversePrimary',
  'background',
  'onBackground',
  'surfaceDim',
  'surfaceBright',
  'surfaceTint',
  'primaryFixed',
  'primaryFixedDim',
  'onPrimaryFixed',
  'onPrimaryFixedVariant',
  'secondaryFixed',
  'secondaryFixedDim',
  'onSecondaryFixed',
  'onSecondaryFixedVariant',
  'tertiaryFixed',
  'tertiaryFixedDim',
  'onTertiaryFixed',
  'onTertiaryFixedVariant',
] as const;

type Variant = 'tonal' | 'content' | 'monochrome';

function buildScheme(hct: Hct, isDark: boolean, contrastLevel: number, variant: Variant = 'tonal'): GeneratedScheme {
  const scheme =
    variant === 'monochrome' ? new SchemeMonochrome(hct, isDark, contrastLevel)
    : variant === 'content' ? new SchemeContent(hct, isDark, contrastLevel)
    : new SchemeTonalSpot(hct, isDark, contrastLevel);
  const hex: Record<string, string> = {};
  const rgb: Record<string, string> = {};

  for (const role of COLOR_ROLES) {
    const dynamicColor = (MaterialDynamicColors as any)[role];
    if (dynamicColor && typeof dynamicColor.getArgb === 'function') {
      const argb = dynamicColor.getArgb(scheme);
      const hexVal = hexFromArgb(argb);
      const kebab = role.replace(/([A-Z])/g, '-$1').toLowerCase();
      hex[kebab] = hexVal;
      rgb[kebab] = hexToRgb(hexVal);
    }
  }

  // Fallbacks for standard tokens if not in dynamic colors
  if (!hex['surface-container']) hex['surface-container'] = hex['surface'] || '#ffffff';
  if (!hex['surface-container-low']) hex['surface-container-low'] = hex['surface'] || '#ffffff';
  if (!hex['surface-container-high']) hex['surface-container-high'] = hex['surface-variant'] || '#ffffff';
  if (!hex['surface-container-highest']) hex['surface-container-highest'] = hex['surface-variant'] || '#ffffff';
  if (!hex['surface-container-lowest']) hex['surface-container-lowest'] = isDark ? '#0f0e11' : '#ffffff';

  return { hex, rgb };
}

export function generateTheme({ brandPrimaryHex }: GenerateThemeOptions): GeneratedTheme {
  const argb = argbFromHex(brandPrimaryHex);
  const hct = Hct.fromInt(argb);
  // A black seed has no hue to build from: it asks for the black-and-white scheme. The brand's own orange asks for the "content" scheme:
  // tonal-spot would read only its hue and turn the logo's vivid orange into a muted brown (#8C4E29), while content keeps the colour
  // itself as the primary container (#F7761A, with dark text at 4.5:1), a vivid burnt orange as the primary (#9C4500, white text at
  // 6.4:1) and warm cream surfaces close to the logo's own background. The contrast of every pair is kept by the same algorithm.
  const upper = brandPrimaryHex.toUpperCase();
  const variant: Variant = upper === MONOCHROME_SEED ? 'monochrome' : upper === BRAND_SEED ? 'content' : 'tonal';

  return {
    light: buildScheme(hct, false, 0.0, variant),
    dark: buildScheme(hct, true, 0.0, variant),
    lightHighContrast: buildScheme(hct, false, 1.0, variant),
    darkHighContrast: buildScheme(hct, true, 1.0, variant),
  };
}

export default generateTheme;


// ── Extra tones for the guest menu ───────────────────────────────────────────────────────────────────────────────────────────────
// The new guest menu (docs/menu/guest-v2-spec.md) is a warm CREAM ground with DEEP parts (the category band, the dish tiles, the lower panel of the dish drawer)
// in the restaurant's own colour. The M3 roles have neither a cream (their surfaces are tinted by the brand hue: pink for the orange) nor a tone-30 brand colour, so
// they come from the same HCT arithmetic here. Pure: a seed and a mode in, hex strings out. The reference's cream measures HCT hue 99, chroma 7, tone 92, and its
// navy hue 267, chroma 38, tone 32; ours keeps the cream and takes the brand's hue for the deep colour.

export interface ExtraTonesOptions {
  brandPrimaryHex: string;
  dark?: boolean;
}

export interface ExtraTones {
  /** The page's ground: cream in light mode, the ordinary dark surface in dark mode. */
  ground: string;
  /** A slightly raised ground (an offer strip, a chip). */
  groundRaised: string;
  /** The category band, the tiles and the lower panel. */
  deep: string;
  /** A step lighter than deep: pills and hover on a deep ground. */
  deepRaised: string;
  /** Text and icons on deep (cream), contrast at least 4.5 : 1 with deep. */
  onDeep: string;
  /** Quieter text on deep, contrast at least 4.5 : 1 with deep. */
  onDeepMuted: string;
  /** The brand's colour for an arrow or an underline on the ground, contrast at least 4.5 : 1 with ground. */
  accent: string;
  /** Text on the ground: the deep colour on the cream, the cream on the dark ground. Contrast at least 4.5 : 1 with ground and ground-raised. */
  ink: string;
  /** Quieter text on the ground (descriptions), contrast at least 4.5 : 1 with ground and ground-raised. */
  inkMuted: string;
  /** The line colour of the pattern on deep parts: deep, a little lighter. */
  pattern: string;
}

const CREAM_HUE = 99;
const CREAM_CHROMA = 7;
// A restaurant that has chosen no colour of its own (its seed is the Restonu orange) gets the reference's colours for the menu: its navy (hue 267, chroma 38; the
// reference measures #2F4B82) and its red for the arrow, the underline and the badge (hue 27). A restaurant with a colour of its own keeps it, deepened.
const REFERENCE_NAVY_HUE = 267;
const REFERENCE_NAVY_CHROMA = 38;
const REFERENCE_RED_HUE = 27;
const REFERENCE_RED_CHROMA = 66;

function clampNumber(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

export function generateExtraTones({ brandPrimaryHex, dark = false }: ExtraTonesOptions): ExtraTones {
  const seed = Hct.fromInt(argbFromHex(brandPrimaryHex));
  const mono = brandPrimaryHex.toUpperCase() === MONOCHROME_SEED;
  const reference = brandPrimaryHex.toUpperCase() === BRAND_SEED;
  const hue = reference ? REFERENCE_NAVY_HUE : seed.hue;
  // A vivid brand colour is calmed for large areas; a muted one is kept from going grey.
  const chroma = mono ? 0 : reference ? REFERENCE_NAVY_CHROMA : clampNumber(seed.chroma * 0.6, 24, 44);
  const hex = (h: number, c: number, tone: number) => hexFromArgb(Hct.from(h, c, tone).toInt());

  // Deep: tone 30 (the reference's navy is 32), darkened until cream text on it reads at 4.5 : 1, whatever the hue.
  let deepTone = 30;
  while (deepTone > 12 && Contrast.ratioOfTones(94, deepTone) < 4.5) deepTone -= 1;
  let mutedTone = 80;
  while (mutedTone < 95 && Contrast.ratioOfTones(mutedTone, deepTone) < 4.5) mutedTone += 1;

  // Accent on the ground: tone 40 on the cream (about 5.4 : 1), tone 80 on the dark ground.
  const groundTone = dark ? 10 : 92;
  let accentTone = dark ? 80 : 40;
  while (accentTone > 5 && accentTone < 98 && Contrast.ratioOfTones(accentTone, groundTone) < 4.5) accentTone += dark ? 2 : -2;

  // Ink on the ground: the deep colour on the cream (about 8 : 1); its quieter step is the brand hue at a lighter tone, kept at 4.5 : 1 on the raised ground too
  // (the raised ground is the darker of the two in light mode). In dark mode the ink is the cream and the quieter step the muted cream.
  const raisedTone = dark ? 16 : 88;
  let inkMutedTone = 42;
  while (!dark && inkMutedTone > 5 && Contrast.ratioOfTones(inkMutedTone, raisedTone) < 4.5) inkMutedTone -= 2;

  return {
    ground: dark ? hex(hue, mono ? 0 : 6, 10) : hex(CREAM_HUE, CREAM_CHROMA, 92),
    groundRaised: dark ? hex(hue, mono ? 0 : 8, 16) : hex(CREAM_HUE, CREAM_CHROMA + 2, 88),
    deep: hex(hue, chroma, deepTone),
    deepRaised: hex(hue, chroma, deepTone + 7),
    onDeep: hex(CREAM_HUE, 8, 94),
    onDeepMuted: hex(CREAM_HUE, 6, mutedTone),
    accent: reference ? hex(REFERENCE_RED_HUE, REFERENCE_RED_CHROMA, accentTone) : hex(hue, mono ? 0 : Math.max(chroma, 36), accentTone),
    ink: dark ? hex(CREAM_HUE, 8, 94) : hex(hue, chroma, deepTone),
    inkMuted: dark ? hex(CREAM_HUE, 6, mutedTone) : hex(hue, mono ? 0 : chroma * 0.8, inkMutedTone),
    pattern: hex(hue, chroma, deepTone + 4),
  };
}
