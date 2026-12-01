/* Enterprise M3 — the canonical MUI theme of the Ent layer (source: mui/mui-m3-theme.js, DESIGN.md Appendix A).
   Real imports instead of window.MaterialUI. This is a SEPARATE theme from the M3* library's (@/design-system/theme):
   nothing is shared and nothing here may change the library's. Colour values live in ./ent-palette.ts only.

   MUI 5 -> 9 changes (recorded):
     - experimental_extendTheme  ->  extendTheme (stabilised in MUI 6).
     - MUI 9 defaults colorSchemeSelector to 'media' when both light and dark are given, which ignores
       data-mui-color-scheme; the source (MUI 5.15) always switched by that attribute, so it is set explicitly.
     - The slider thumb halo was a colour function over the primary channel variable at 8% alpha; written with
       color-mix so no colour function appears outside ent-palette.ts (identical result).
   MUI still only takes the light / dark scheme keys, so the high-contrast pair ships as a second theme object and
   EntThemeProvider picks between them by mode (the source's documented four-scheme contract). */
import { extendTheme } from '@mui/material/styles';
import { L, D, LHC, DHC, shadowTone } from './ent-palette';
import type { EntRoleMap } from './ent-palette';

export const entShape = { none: 0, xs: 4, sm: 8, md: 12, lg: 16, lgInc: 20, xl: 28, xlInc: 32, xxl: 48, full: 1000 };
const shape = entShape;

const typescale = {
  displayLarge:   { fontSize: '3.5625rem', lineHeight: '4rem',    fontWeight: 400, letterSpacing: '-0.015625rem' },
  displayMedium:  { fontSize: '2.8125rem', lineHeight: '3.25rem', fontWeight: 400, letterSpacing: 0 },
  displaySmall:   { fontSize: '2.25rem',   lineHeight: '2.75rem', fontWeight: 400, letterSpacing: 0 },
  headlineLarge:  { fontSize: '2rem',      lineHeight: '2.5rem',  fontWeight: 400, letterSpacing: 0 },
  headlineMedium: { fontSize: '1.75rem',   lineHeight: '2.25rem', fontWeight: 400, letterSpacing: 0 },
  headlineSmall:  { fontSize: '1.5rem',    lineHeight: '2rem',    fontWeight: 400, letterSpacing: 0 },
  titleLarge:     { fontSize: '1.375rem',  lineHeight: '1.75rem', fontWeight: 400, letterSpacing: 0 },
  titleMedium:    { fontSize: '1rem',      lineHeight: '1.5rem',  fontWeight: 500, letterSpacing: '0.009375rem' },
  titleSmall:     { fontSize: '0.875rem',  lineHeight: '1.25rem', fontWeight: 500, letterSpacing: '0.00625rem' },
  bodyLarge:      { fontSize: '1rem',      lineHeight: '1.5rem',  fontWeight: 400, letterSpacing: '0.03125rem' },
  bodyMedium:     { fontSize: '0.875rem',  lineHeight: '1.25rem', fontWeight: 400, letterSpacing: '0.015625rem' },
  bodySmall:      { fontSize: '0.75rem',   lineHeight: '1rem',    fontWeight: 400, letterSpacing: '0.025rem' },
  labelLarge:     { fontSize: '0.875rem',  lineHeight: '1.25rem', fontWeight: 500, letterSpacing: '0.00625rem' },
  labelMedium:    { fontSize: '0.75rem',   lineHeight: '1rem',    fontWeight: 500, letterSpacing: '0.03125rem' },
  labelSmall:     { fontSize: '0.6875rem', lineHeight: '1rem',    fontWeight: 500, letterSpacing: '0.03125rem' },
};

// Every M3 role is exposed on the palette AND mapped onto the MUI keys MUI's own internals read.
function palette(m: EntRoleMap, mode: 'light' | 'dark') {
  return {
    mode,
    primary:   { main: m.primary, contrastText: m.onPrimary, container: m.primaryContainer, onContainer: m.onPrimaryContainer },
    secondary: { main: m.secondary, contrastText: m.onSecondary, container: m.secondaryContainer, onContainer: m.onSecondaryContainer },
    tertiary:  { main: m.tertiary, contrastText: m.onTertiary, container: m.tertiaryContainer, onContainer: m.onTertiaryContainer },
    error:     { main: m.error, contrastText: m.onError, container: m.errorContainer, onContainer: m.onErrorContainer },
    success:   { main: m.success, contrastText: m.onSuccess, container: m.successContainer, onContainer: m.onSuccessContainer },
    warning:   { main: m.warning, contrastText: m.onWarning, container: m.warningContainer, onContainer: m.onWarningContainer },
    info:      { main: m.info, contrastText: m.onInfo, container: m.infoContainer, onContainer: m.onInfoContainer },
    background: { default: m.surface, paper: m.surfaceContainerLow },
    text: { primary: m.onSurface, secondary: m.onSurfaceVariant, disabled: m.onSurface },
    divider: m.outlineVariant,
    action: {
      active: m.onSurfaceVariant,
      hoverOpacity: 0.08, focusOpacity: 0.10, selectedOpacity: 0.10,
      disabledOpacity: 0.38, activatedOpacity: 0.12,
    },
    // M3 surface + utility roles, addressable as theme.vars.palette.m3.<role>
    m3: {
      surface: m.surface, onSurface: m.onSurface,
      surfaceVariant: m.surfaceVariant, onSurfaceVariant: m.onSurfaceVariant,
      surfaceDim: m.surfaceDim, surfaceBright: m.surfaceBright,
      surfaceContainerLowest: m.surfaceContainerLowest, surfaceContainerLow: m.surfaceContainerLow,
      surfaceContainer: m.surfaceContainer, surfaceContainerHigh: m.surfaceContainerHigh,
      surfaceContainerHighest: m.surfaceContainerHighest,
      outline: m.outline, outlineVariant: m.outlineVariant,
      inverseSurface: m.inverseSurface, inverseOnSurface: m.inverseOnSurface, inversePrimary: m.inversePrimary,
      shadow: m.shadow, scrim: m.scrim,
    },
  };
}

// Elevation ladder — indices 0-5 carry the M3 levels, 6-24 repeat level 5 so M2 depths can't be reached.
const key = shadowTone(0.30);
const amb = shadowTone(0.15);
const e = [
  'none',
  '0 1px 2px 0 ' + key + ', 0 1px 3px 1px ' + amb,
  '0 1px 2px 0 ' + key + ', 0 2px 6px 2px ' + amb,
  '0 4px 8px 3px ' + amb + ', 0 1px 3px 0 ' + key,
  '0 6px 10px 4px ' + amb + ', 0 2px 3px 0 ' + key,
  '0 8px 12px 6px ' + amb + ', 0 4px 4px 0 ' + key,
];
const shadows = e.concat(new Array(19).fill(e[5]));

function build(lightMap: EntRoleMap, darkMap: EntRoleMap) {
  return extendTheme({
    cssVarPrefix: 'md',
    colorSchemeSelector: 'data-mui-color-scheme',
    colorSchemes: {
      light: { palette: palette(lightMap, 'light') },
      dark:  { palette: palette(darkMap, 'dark') },
    },
    // M3 window size classes override MUI's defaults (DESIGN.md §1.6.4).
    breakpoints: { values: { compact: 0, medium: 600, expanded: 840, large: 1200, xlarge: 1600 } },
    spacing: 4,
    shape: { borderRadius: shape.md },
    m3: { shape, state: { hover: 0.08, focus: 0.10, pressed: 0.10, dragged: 0.16, disabledContent: 0.38, disabledContainer: 0.12 } },
    shadows,
    typography: Object.assign({
      fontFamily: '"Roboto Flex", Roboto, "Noto Sans Devanagari", "Noto Sans Gujarati", "Helvetica Neue", Arial, system-ui, sans-serif',
      fontFamilyBrand: '"Roboto Serif", Georgia, "Times New Roman", serif',
      fontFamilyMono: '"Roboto Mono", "SF Mono", Consolas, "Liberation Mono", monospace',
    }, typescale, {
      button: Object.assign({}, typescale.labelLarge, { textTransform: 'none' }),
      // M3 roles mapped onto the MUI variant names MUI components use internally.
      h1: typescale.headlineLarge, h2: typescale.headlineMedium, h3: typescale.headlineSmall,
      h4: typescale.titleLarge, h5: typescale.titleMedium, h6: typescale.titleMedium,
      subtitle1: typescale.titleMedium, subtitle2: typescale.titleSmall,
      body1: typescale.bodyLarge, body2: typescale.bodyMedium,
      caption: typescale.bodySmall, overline: Object.assign({}, typescale.labelSmall, { textTransform: 'none' }),
    }),
    transitions: {
      easing: {
        easeInOut: 'cubic-bezier(0.2, 0, 0, 1)',
        easeOut: 'cubic-bezier(0, 0, 0, 1)',
        easeIn: 'cubic-bezier(0.3, 0, 1, 1)',
        sharp: 'cubic-bezier(0.2, 0, 0, 1)',
        standard: 'cubic-bezier(0.2, 0, 0, 1)',
        standardAccelerate: 'cubic-bezier(0.3, 0, 1, 1)',
        standardDecelerate: 'cubic-bezier(0, 0, 0, 1)',
        emphasized: 'cubic-bezier(0.2, 0, 0, 1)',
        emphasizedAccelerate: 'cubic-bezier(0.3, 0, 0.8, 0.15)',
        emphasizedDecelerate: 'cubic-bezier(0.05, 0.7, 0.1, 1)',
      },
      duration: {
        shortest: 50, shorter: 100, short: 150, standard: 200, complex: 400, enteringScreen: 400, leavingScreen: 200,
        short1: 50, short2: 100, short3: 150, short4: 200,
        medium1: 250, medium2: 300, medium3: 350, medium4: 400,
        long1: 450, long2: 500, long3: 550, long4: 600,
      },
    },
    components: {
      MuiCssBaseline: { styleOverrides: {
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': { animationDuration: '1ms !important', transitionDuration: '1ms !important', scrollBehavior: 'auto !important' },
        },
        ':where(button, a, [role="button"], input, select, textarea):focus-visible': {
          outline: '3px solid var(--md-palette-secondary-main)', outlineOffset: '2px',
        },
      } },
      // M3 semantics win: MUI's Material 2 defaults are treated as bugs (R3).
      MuiButtonBase: { defaultProps: { disableRipple: false } },
      MuiButton: {
        defaultProps: { disableElevation: true, size: 'medium' },
        styleOverrides: { root: { textTransform: 'none', borderRadius: shape.full, minHeight: 40, paddingInline: 16, minWidth: 0 } },
      },
      MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiCard: { defaultProps: { elevation: 0 }, styleOverrides: { root: { borderRadius: shape.md, backgroundImage: 'none' } } },
      MuiDialog: { styleOverrides: { paper: { borderRadius: shape.xl, backgroundColor: 'var(--md-palette-m3-surfaceContainerHigh)', backgroundImage: 'none', boxShadow: shadows[3] } } },
      MuiDialogTitle: { styleOverrides: { root: Object.assign({ padding: 24, paddingBottom: 16 }, typescale.headlineSmall) } },
      MuiDialogContent: { styleOverrides: { root: { padding: '0 24px', color: 'var(--md-palette-text-secondary)' } } },
      MuiDialogActions: { styleOverrides: { root: { padding: 24, gap: 8 } } },
      MuiMenu: { styleOverrides: { paper: { borderRadius: shape.xs, backgroundColor: 'var(--md-palette-m3-surfaceContainer)', backgroundImage: 'none', boxShadow: shadows[2], minWidth: 112, maxWidth: 280 } } },
      MuiMenuItem: { styleOverrides: { root: Object.assign({ minHeight: 48, paddingInline: 12 }, typescale.labelLarge) } },
      MuiTooltip: {
        defaultProps: { enterDelay: 500, leaveDelay: 150, enterTouchDelay: 0, arrow: false },
        styleOverrides: {
          tooltip: Object.assign({ backgroundColor: 'var(--md-palette-m3-inverseSurface)', color: 'var(--md-palette-m3-inverseOnSurface)', borderRadius: shape.xs, maxWidth: 200, padding: '4px 8px' }, typescale.bodySmall),
        },
      },
      MuiChip: { styleOverrides: { root: Object.assign({ height: 32, borderRadius: shape.sm }, typescale.labelLarge) } },
      MuiTextField: { defaultProps: { variant: 'filled' } },
      MuiFilledInput: { defaultProps: { disableUnderline: false }, styleOverrides: { root: { backgroundColor: 'var(--md-palette-m3-surfaceContainerHighest)', borderRadius: shape.xs + 'px ' + shape.xs + 'px 0 0', '&:hover': { backgroundColor: 'var(--md-palette-m3-surfaceContainerHighest)' }, '&.Mui-focused': { backgroundColor: 'var(--md-palette-m3-surfaceContainerHighest)' } } } },
      MuiOutlinedInput: { styleOverrides: { root: { borderRadius: shape.xs }, notchedOutline: { borderColor: 'var(--md-palette-m3-outline)' } } },
      MuiTab: { styleOverrides: { root: Object.assign({ textTransform: 'none', minHeight: 48, minWidth: 90 }, typescale.titleSmall) } },
      MuiTabs: { styleOverrides: { indicator: { height: 3, borderRadius: '3px 3px 0 0' } } },
      MuiAppBar: { defaultProps: { elevation: 0, color: 'transparent', position: 'sticky' }, styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiToolbar: { styleOverrides: { root: { minHeight: 64, paddingInline: 16, '@media (min-width:600px)': { minHeight: 64, paddingInline: 16 } } } },
      MuiListItemButton: { styleOverrides: { root: { minHeight: 56, paddingInline: 16 } } },
      MuiListSubheader: { styleOverrides: { root: Object.assign({ height: 56, lineHeight: '56px', color: 'var(--md-palette-text-secondary)', backgroundColor: 'transparent' }, typescale.titleSmall) } },
      MuiDivider: { styleOverrides: { root: { borderColor: 'var(--md-palette-m3-outlineVariant)' } } },
      MuiFab: { styleOverrides: { root: { borderRadius: shape.lg, boxShadow: shadows[3], textTransform: 'none', '&:hover': { boxShadow: shadows[4] }, '&:active': { boxShadow: shadows[3] } } } },
      MuiSnackbarContent: { styleOverrides: { root: Object.assign({ backgroundColor: 'var(--md-palette-m3-inverseSurface)', color: 'var(--md-palette-m3-inverseOnSurface)', borderRadius: shape.xs, boxShadow: shadows[3], minWidth: 344 }, typescale.bodyMedium) } },
      MuiLinearProgress: { styleOverrides: { root: { height: 4, borderRadius: shape.full, backgroundColor: 'var(--md-palette-secondary-container)' }, bar: { borderRadius: shape.full } } },
      MuiSwitch: { styleOverrides: { root: { width: 52, height: 32, padding: 0 } } },
      MuiSlider: { styleOverrides: { root: { height: 16 }, rail: { height: 16, opacity: 1, backgroundColor: 'var(--md-palette-secondary-container)', borderRadius: shape.full }, track: { height: 16, border: 'none', borderRadius: shape.full }, thumb: { width: 4, height: 44, borderRadius: shape.full, '&:hover, &.Mui-focusVisible': { boxShadow: '0 0 0 8px color-mix(in srgb, var(--md-palette-primary-main) 8%, transparent)' } } } },
      MuiBadge: { styleOverrides: { badge: Object.assign({ minWidth: 16, height: 16, borderRadius: shape.full }, typescale.labelSmall) } },
      MuiBottomNavigation: { styleOverrides: { root: { height: 80, backgroundColor: 'var(--md-palette-m3-surfaceContainer)' } } },
      MuiBottomNavigationAction: { styleOverrides: { root: { gap: 4 }, label: Object.assign({}, typescale.labelMedium, { '&.Mui-selected': typescale.labelMedium }) } },
      MuiDrawer: { styleOverrides: { paper: { width: 360, backgroundImage: 'none', border: 'none' } } },
      MuiTableCell: { styleOverrides: {
        root: { paddingInline: 16, borderColor: 'var(--md-palette-m3-outlineVariant)' },
        head: Object.assign({ height: 48, color: 'var(--md-palette-text-secondary)', backgroundColor: 'var(--md-palette-m3-surface)' }, typescale.titleSmall),
        body: Object.assign({ height: 56 }, typescale.bodyMedium),
      } },
      MuiCheckbox: { defaultProps: { disableRipple: false }, styleOverrides: { root: { padding: 11 } } },
      MuiRadio: { styleOverrides: { root: { padding: 10 } } },
      MuiIconButton: { styleOverrides: { root: { width: 40, height: 40 } } },
      MuiToggleButton: { styleOverrides: { root: Object.assign({ textTransform: 'none', minWidth: 48, height: 40, borderColor: 'var(--md-palette-m3-outline)', '&.Mui-selected': { backgroundColor: 'var(--md-palette-secondary-container)', color: 'var(--md-palette-secondary-onContainer)' } }, typescale.labelLarge) } },
      MuiToggleButtonGroup: { styleOverrides: { root: { borderRadius: shape.full, overflow: 'hidden' } } },
    },
  } as any);
}

/** Light + dark carry the standard palette. */
export const entTheme: any = build(L, D);
/** The generated high-contrast pair, as a second theme object (see the header note). */
export const entThemeHighContrast: any = build(LHC, DHC);
