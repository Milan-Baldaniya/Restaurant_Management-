import {
  argbFromHex,
  hexFromArgb,
  Hct,
  SchemeTonalSpot,
  SchemeContent,
  SchemeMonochrome,
  MaterialDynamicColors,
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
