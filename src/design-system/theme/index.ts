/* eslint-disable */
import { extendTheme } from '@mui/material/styles';
import type { CssVarsTheme, Theme } from '@mui/material/styles';
import './types';

const M3Schemes = require('./m3-scheme-tokens.js');
const M3Sys = require('./m3-sys-tokens.js');

export { M3Schemes, M3Sys };

function palette(m: any, mode: 'light' | 'dark') {
  const p: any = {
    mode: mode,
    primary:   { main: m.primary,   contrastText: m.onPrimary,   container: m.primaryContainer,   onContainer: m.onPrimaryContainer },
    secondary: { main: m.secondary, contrastText: m.onSecondary, container: m.secondaryContainer, onContainer: m.onSecondaryContainer },
    tertiary:  { main: m.tertiary,  contrastText: m.onTertiary,  container: m.tertiaryContainer,  onContainer: m.onTertiaryContainer },
    error:     { main: m.error,     contrastText: m.onError,     container: m.errorContainer,     onContainer: m.onErrorContainer },
    background: { default: m.surface, paper: m.surfaceContainerLow },
    text: { primary: m.onSurface, secondary: m.onSurfaceVariant, disabled: m.onSurface },
    divider: m.outlineVariant,
    action: {
      active: m.onSurfaceVariant,
      hoverOpacity: M3Sys.state.hover,
      focusOpacity: M3Sys.state.focus,
      selectedOpacity: M3Sys.state.pressed,
      disabledOpacity: M3Sys.state.disabledContent,
      activatedOpacity: M3Sys.state.disabledContainer
    },
    m3: {}
  };
  Object.keys(m).forEach(function (role) { p.m3[role] = m[role]; });
  return p;
}

function shadows(scheme: any, hardened: boolean) {
  const e = hardened ? M3Sys.elevation.map(() => M3Sys.elevation[0]) : M3Sys.elevation.slice();
  const out = e.slice(0, 6);
  while (out.length < 25) out.push(e[5]);
  return out;
}

function buildTheme(lightMap: any, darkMap: any, hardened: boolean) {
  const sh = shadows(lightMap, hardened);
  return extendTheme({
    cssVarPrefix: 'md',
    // MUI 9 defaults to 'media', which emits the dark/HC-dark values under @media (prefers-color-scheme: dark) and
    // ignores data-mui-color-scheme — so dark never reached M3* components unless the OS preferred it. Select by attribute.
    colorSchemeSelector: 'data-mui-color-scheme',
    colorSchemes: {
      light: { palette: palette(lightMap, 'light') },
      dark:  { palette: palette(darkMap, 'dark') }
    },
    breakpoints: { values: { compact: 0, medium: 600, expanded: 840, large: 1200, xlarge: 1600 } },
    spacing: M3Sys.spacing['1'],
    shape: { borderRadius: M3Sys.shape.medium },
    m3: {
      shape: M3Sys.shape,
      state: M3Sys.state,
      spacing: M3Sys.spacing,
      layout: M3Sys.layout,
      elevation: M3Sys.elevation,
      highContrast: !!hardened,
      spring: M3Sys.motion.spring,
      motionScheme: 'expressive'
    },
    shadows: sh as any,
    typography: Object.assign({
      fontFamily: M3Sys.typeface.plain,
      fontFamilyBrand: M3Sys.typeface.brand,
      fontFamilyDisplay: M3Sys.typeface.display,
      fontFamilyMono: M3Sys.typeface.mono,
      fontWeightRegular: M3Sys.weight.regular,
      fontWeightMedium: M3Sys.weight.medium,
      fontWeightBold: M3Sys.weight.bold
    }, M3Sys.typescale, {
      button: Object.assign({}, M3Sys.typescale.labelLarge, { textTransform: 'none' }),
      h1: M3Sys.typescale.headlineLarge, h2: M3Sys.typescale.headlineMedium, h3: M3Sys.typescale.headlineSmall,
      h4: M3Sys.typescale.titleLarge, h5: M3Sys.typescale.titleMedium, h6: M3Sys.typescale.titleMedium,
      subtitle1: M3Sys.typescale.titleMedium, subtitle2: M3Sys.typescale.titleSmall,
      body1: M3Sys.typescale.bodyLarge, body2: M3Sys.typescale.bodyMedium,
      caption: M3Sys.typescale.bodySmall, overline: Object.assign({}, M3Sys.typescale.labelSmall, { textTransform: 'none' })
    }),
    transitions: { easing: M3Sys.motion.easing, duration: M3Sys.motion.duration },
    components: {
      MuiCssBaseline: { styleOverrides: {
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': {
            animationDuration: M3Sys.motion.duration.reduced + 'ms !important',
            transitionDuration: M3Sys.motion.duration.reduced + 'ms !important'
          }
        },
        ':where(button, a, [role="button"], input, select, textarea):focus-visible': {
          outline: '3px solid var(--md-palette-secondary-main)', outlineOffset: '2px'
        }
      } },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: { root: hardened
          ? { backgroundImage: 'none', border: '1px solid var(--md-palette-m3-outline)' }
          : { backgroundImage: 'none' } }
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { textTransform: 'none', borderRadius: M3Sys.shape.full, minWidth: 0 } }
      }
    }
  } as any);
}

export const standardTheme: Theme & CssVarsTheme = buildTheme(M3Schemes.light, M3Schemes.dark, false) as any;
export const highContrastTheme: Theme & CssVarsTheme = buildTheme(M3Schemes.lightHc, M3Schemes.darkHc, true) as any;

export const M3Theme = {
  standard: standardTheme,
  highContrast: highContrastTheme,
  modes: ['light', 'dark', 'lightHc', 'darkHc'] as const,
  get: function (mode: string) {
    const m = String(mode || '').toLowerCase();
    const hc = m === 'lighthc' || m === 'darkhc';
    const dark = m === 'dark' || m === 'darkhc';
    return {
      theme: hc ? highContrastTheme : standardTheme,
      colorScheme: dark ? ('dark' as const) : ('light' as const),
      highContrast: hc,
      mode: mode
    };
  }
};

if (typeof window !== 'undefined') {
  (window as any).M3Theme = M3Theme;
}

export { M3ThemeProvider, useM3Theme } from '../src/foundations/useM3Theme';
export * from './hct';
export * from './seed-presets';
export default M3Theme;
