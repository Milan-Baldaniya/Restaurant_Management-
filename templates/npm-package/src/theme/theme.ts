/* The canonical MUI theme. DESIGN.md Appendix A.
   Layer 1: the ONLY file in the package where a hex value may appear. Values are generated from the
   Figma extraction (see reference/tokens.ts and reference/color.json) — regenerate, never hand-edit.

   MUI v5's extendTheme accepts only the "light" and "dark" scheme keys, so the generated high-contrast
   pair ships as a second theme object. EntThemeProvider selects between them by mode, keeping the
   four-scheme contract (R5) intact. */
import { experimental_extendTheme as extendTheme } from '@mui/material/styles';
import type { CssVarsTheme, Theme } from '@mui/material/styles';
import './types';

export const shape = { none: 0, xs: 4, sm: 8, md: 12, lg: 16, lgInc: 20, xl: 28, xlInc: 32, xxl: 48, full: 1000 } as const;

export const state = {
  hover: 0.08, focus: 0.10, pressed: 0.10, dragged: 0.16,
  disabledContent: 0.38, disabledContainer: 0.12,
} as const;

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
} as const;

type RoleMap = Record<string, string>;

const L: RoleMap = {
  primary: '#6750A4', onPrimary: '#FFFFFF', primaryContainer: '#EADDFF', onPrimaryContainer: '#4F378A',
  secondary: '#625B71', onSecondary: '#FFFFFF', secondaryContainer: '#E8DEF8', onSecondaryContainer: '#4A4459',
  tertiary: '#7D5260', onTertiary: '#FFFFFF', tertiaryContainer: '#FFD8E4', onTertiaryContainer: '#633B48',
  error: '#B3261E', onError: '#FFFFFF', errorContainer: '#F9DEDC', onErrorContainer: '#852221',
  surface: '#FEF7FF', onSurface: '#1D1B20', surfaceVariant: '#E7E0EC', onSurfaceVariant: '#49454F',
  surfaceDim: '#DED8E1', surfaceBright: '#FEF7FF',
  surfaceContainerLowest: '#FFFFFF', surfaceContainerLow: '#F7F2FA', surfaceContainer: '#F3EDF7',
  surfaceContainerHigh: '#ECE6F0', surfaceContainerHighest: '#E6E0E9',
  outline: '#79747E', outlineVariant: '#CAC4D0',
  inverseSurface: '#322F35', inverseOnSurface: '#F5EFF7', inversePrimary: '#D0BCFF',
  shadow: '#000000', scrim: '#000000',
  success: '#146C2E', onSuccess: '#FFFFFF', successContainer: '#C4EED0', onSuccessContainer: '#0A5222',
  warning: '#8B5000', onWarning: '#FFFFFF', warningContainer: '#FFDDB3', onWarningContainer: '#6B3D00',
  info: '#00639B', onInfo: '#FFFFFF', infoContainer: '#CFE5FF', onInfoContainer: '#004A77',
};

const D: RoleMap = {
  primary: '#D0BCFF', onPrimary: '#381E72', primaryContainer: '#4F378B', onPrimaryContainer: '#EADDFF',
  secondary: '#CCC2DC', onSecondary: '#332D41', secondaryContainer: '#4A4458', onSecondaryContainer: '#E8DEF8',
  tertiary: '#EFB8C8', onTertiary: '#492532', tertiaryContainer: '#633B48', onTertiaryContainer: '#FFD8E4',
  error: '#F2B8B5', onError: '#601410', errorContainer: '#8C1D18', onErrorContainer: '#F9DEDC',
  surface: '#141218', onSurface: '#E6E0E9', surfaceVariant: '#49454F', onSurfaceVariant: '#CAC4D0',
  surfaceDim: '#141218', surfaceBright: '#3B383E',
  surfaceContainerLowest: '#0F0D13', surfaceContainerLow: '#1D1B20', surfaceContainer: '#211F26',
  surfaceContainerHigh: '#2B2930', surfaceContainerHighest: '#36343B',
  outline: '#938F99', outlineVariant: '#49454F',
  inverseSurface: '#E6E0E9', inverseOnSurface: '#322F35', inversePrimary: '#6750A4',
  shadow: '#000000', scrim: '#000000',
  success: '#A8D5B5', onSuccess: '#003913', successContainer: '#00531F', onSuccessContainer: '#C4EED0',
  warning: '#FFB870', onWarning: '#4A2800', warningContainer: '#6B3D00', onWarningContainer: '#FFDDB3',
  info: '#9BCBFA', onInfo: '#003354', infoContainer: '#004A77', onInfoContainer: '#CFE5FF',
};

const LHC: RoleMap = { ...L,
  primary: '#27174E', primaryContainer: '#493971', onPrimaryContainer: '#FFFFFF',
  secondary: '#27174E', secondaryContainer: '#493971', onSecondaryContainer: '#FFFFFF',
  tertiary: '#420E24', tertiaryContainer: '#6B2F45', onTertiaryContainer: '#FFFFFF',
  error: '#440F0E', errorContainer: '#6E2F2C', onErrorContainer: '#FFFFFF',
  surface: '#FDF7FF', onSurface: '#000000', onSurfaceVariant: '#25232B',
  outline: '#45414A', outlineVariant: '#45414A', inversePrimary: '#F1E8FF',
};

const DHC: RoleMap = { ...D,
  primary: '#FFF9FF', onPrimary: '#000000', primaryContainer: '#D3C1FF', onPrimaryContainer: '#000000',
  secondary: '#FFF9FF', onSecondary: '#000000', secondaryContainer: '#D3C1FF', onSecondaryContainer: '#000000',
  tertiary: '#FFF9F9', onTertiary: '#000000', tertiaryContainer: '#FFB7CD', onTertiaryContainer: '#000000',
  error: '#FFF9F9', onError: '#000000', errorContainer: '#FFB9B3', onErrorContainer: '#000000',
  onSurface: '#FFFFFF', onSurfaceVariant: '#FFF9FF', outline: '#CEC8D4', outlineVariant: '#CEC8D4',
  inversePrimary: '#2F2056',
};

function accent(m: RoleMap, name: string) {
  const cap = name[0]!.toUpperCase() + name.slice(1);
  return {
    main: m[name]!, contrastText: m['on' + cap]!,
    container: m[name + 'Container']!, onContainer: m['on' + cap + 'Container']!,
  };
}

function palette(m: RoleMap, mode: 'light' | 'dark') {
  return {
    mode,
    primary: accent(m, 'primary'),
    secondary: accent(m, 'secondary'),
    tertiary: accent(m, 'tertiary'),
    error: accent(m, 'error'),
    success: accent(m, 'success'),
    warning: accent(m, 'warning'),
    info: accent(m, 'info'),
    background: { default: m.surface!, paper: m.surfaceContainerLow! },
    text: { primary: m.onSurface!, secondary: m.onSurfaceVariant!, disabled: m.onSurface! },
    divider: m.outlineVariant!,
    action: {
      active: m.onSurfaceVariant!,
      hoverOpacity: state.hover, focusOpacity: state.focus, selectedOpacity: state.pressed,
      disabledOpacity: state.disabledContent, activatedOpacity: state.disabledContainer,
    },
    m3: {
      surface: m.surface!, onSurface: m.onSurface!,
      surfaceVariant: m.surfaceVariant!, onSurfaceVariant: m.onSurfaceVariant!,
      surfaceDim: m.surfaceDim!, surfaceBright: m.surfaceBright!,
      surfaceContainerLowest: m.surfaceContainerLowest!, surfaceContainerLow: m.surfaceContainerLow!,
      surfaceContainer: m.surfaceContainer!, surfaceContainerHigh: m.surfaceContainerHigh!,
      surfaceContainerHighest: m.surfaceContainerHighest!,
      outline: m.outline!, outlineVariant: m.outlineVariant!,
      inverseSurface: m.inverseSurface!, inverseOnSurface: m.inverseOnSurface!, inversePrimary: m.inversePrimary!,
      shadow: m.shadow!, scrim: m.scrim!,
    },
  };
}

// Elevation: indices 0-5 carry the M3 levels; 6-24 repeat level 5 so M2 depths cannot be reached.
const levels = [
  'none',
  '0 1px 2px 0 rgb(0 0 0 / 0.30), 0 1px 3px 1px rgb(0 0 0 / 0.15)',
  '0 1px 2px 0 rgb(0 0 0 / 0.30), 0 2px 6px 2px rgb(0 0 0 / 0.15)',
  '0 4px 8px 3px rgb(0 0 0 / 0.15), 0 1px 3px 0 rgb(0 0 0 / 0.30)',
  '0 6px 10px 4px rgb(0 0 0 / 0.15), 0 2px 3px 0 rgb(0 0 0 / 0.30)',
  '0 8px 12px 6px rgb(0 0 0 / 0.15), 0 4px 4px 0 rgb(0 0 0 / 0.30)',
];
const shadows = [...levels, ...new Array(19).fill(levels[5])] as never;

function build(light: RoleMap, dark: RoleMap) {
  return extendTheme({
    cssVarPrefix: 'md',
    colorSchemes: { light: { palette: palette(light, 'light') }, dark: { palette: palette(dark, 'dark') } },
    breakpoints: { values: { compact: 0, medium: 600, expanded: 840, large: 1200, xlarge: 1600 } },
    spacing: 4,
    shape: { borderRadius: shape.md },
    m3: { shape, state },
    shadows,
    typography: {
      fontFamily: '"Roboto Flex", Roboto, "Helvetica Neue", Arial, system-ui, sans-serif',
      fontFamilyBrand: '"Roboto Serif", Georgia, "Times New Roman", serif',
      fontFamilyMono: '"Roboto Mono", "SF Mono", Consolas, "Liberation Mono", monospace',
      ...typescale,
      button: { ...typescale.labelLarge, textTransform: 'none' },
      h1: typescale.headlineLarge, h2: typescale.headlineMedium, h3: typescale.headlineSmall,
      h4: typescale.titleLarge, h5: typescale.titleMedium, h6: typescale.titleMedium,
      subtitle1: typescale.titleMedium, subtitle2: typescale.titleSmall,
      body1: typescale.bodyLarge, body2: typescale.bodyMedium,
      caption: typescale.bodySmall,
      overline: { ...typescale.labelSmall, textTransform: 'none' },
    },
    transitions: {
      easing: {
        easeInOut: 'cubic-bezier(0.2, 0, 0, 1)', easeOut: 'cubic-bezier(0, 0, 0, 1)',
        easeIn: 'cubic-bezier(0.3, 0, 1, 1)', sharp: 'cubic-bezier(0.2, 0, 0, 1)',
        standard: 'cubic-bezier(0.2, 0, 0, 1)',
        standardAccelerate: 'cubic-bezier(0.3, 0, 1, 1)',
        standardDecelerate: 'cubic-bezier(0, 0, 0, 1)',
        emphasized: 'cubic-bezier(0.2, 0, 0, 1)',
        emphasizedAccelerate: 'cubic-bezier(0.3, 0, 0.8, 0.15)',
        emphasizedDecelerate: 'cubic-bezier(0.05, 0.7, 0.1, 1)',
      },
      duration: {
        shortest: 50, shorter: 100, short: 150, standard: 200, complex: 400,
        enteringScreen: 400, leavingScreen: 200,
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
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { textTransform: 'none', borderRadius: shape.full, minHeight: 40, paddingInline: 16, minWidth: 0 } },
      },
      MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiCard: { defaultProps: { elevation: 0 }, styleOverrides: { root: { borderRadius: shape.md, backgroundImage: 'none' } } },
      MuiDialog: { styleOverrides: { paper: { borderRadius: shape.xl, backgroundColor: 'var(--md-palette-m3-surfaceContainerHigh)', backgroundImage: 'none' } } },
      MuiDialogTitle: { styleOverrides: { root: { padding: 24, paddingBottom: 16, ...typescale.headlineSmall } } },
      MuiDialogContent: { styleOverrides: { root: { padding: '0 24px' } } },
      MuiDialogActions: { styleOverrides: { root: { padding: 24, gap: 8 } } },
      MuiMenu: { styleOverrides: { paper: { borderRadius: shape.xs, backgroundColor: 'var(--md-palette-m3-surfaceContainer)', minWidth: 112, maxWidth: 280 } } },
      MuiMenuItem: { styleOverrides: { root: { minHeight: 48, paddingInline: 12, ...typescale.labelLarge } } },
      MuiTooltip: {
        defaultProps: { enterDelay: 500, leaveDelay: 150, enterTouchDelay: 0 },
        styleOverrides: { tooltip: { backgroundColor: 'var(--md-palette-m3-inverseSurface)', color: 'var(--md-palette-m3-inverseOnSurface)', borderRadius: shape.xs, maxWidth: 200, padding: '4px 8px', ...typescale.bodySmall } },
      },
      MuiChip: { styleOverrides: { root: { height: 32, borderRadius: shape.sm, ...typescale.labelLarge } } },
      MuiTextField: { defaultProps: { variant: 'filled', fullWidth: true } },
      MuiFilledInput: { styleOverrides: { root: { backgroundColor: 'var(--md-palette-m3-surfaceContainerHighest)', borderRadius: `${shape.xs}px ${shape.xs}px 0 0` } } },
      MuiOutlinedInput: { styleOverrides: { root: { borderRadius: shape.xs }, notchedOutline: { borderColor: 'var(--md-palette-m3-outline)' } } },
      MuiTab: { styleOverrides: { root: { textTransform: 'none', minHeight: 48, minWidth: 90, ...typescale.titleSmall } } },
      MuiTabs: { styleOverrides: { indicator: { height: 3, borderRadius: '3px 3px 0 0' } } },
      MuiAppBar: { defaultProps: { elevation: 0, color: 'transparent', position: 'sticky' } },
      MuiToolbar: { styleOverrides: { root: { minHeight: 64, paddingInline: 16 } } },
      MuiListItemButton: { styleOverrides: { root: { minHeight: 56, paddingInline: 16 } } },
      MuiListSubheader: { styleOverrides: { root: { height: 56, lineHeight: '56px', backgroundColor: 'transparent', ...typescale.titleSmall } } },
      MuiDivider: { styleOverrides: { root: { borderColor: 'var(--md-palette-m3-outlineVariant)' } } },
      MuiFab: { styleOverrides: { root: { borderRadius: shape.lg, textTransform: 'none' } } },
      MuiLinearProgress: { styleOverrides: { root: { height: 4, borderRadius: shape.full }, bar: { borderRadius: shape.full } } },
      MuiSwitch: { styleOverrides: { root: { width: 52, height: 32, padding: 0 } } },
      MuiBadge: { styleOverrides: { badge: { minWidth: 16, height: 16, borderRadius: shape.full, ...typescale.labelSmall } } },
      MuiBottomNavigation: { styleOverrides: { root: { height: 80, backgroundColor: 'var(--md-palette-m3-surfaceContainer)' } } },
      MuiDrawer: { styleOverrides: { paper: { width: 360, backgroundImage: 'none', border: 'none' } } },
      MuiTableCell: { styleOverrides: {
        root: { paddingInline: 16, borderColor: 'var(--md-palette-m3-outlineVariant)' },
        head: { height: 48, ...typescale.titleSmall },
        body: { height: 56, ...typescale.bodyMedium },
      } },
      MuiToggleButton: { styleOverrides: { root: { textTransform: 'none', minWidth: 48, height: 40, borderColor: 'var(--md-palette-m3-outline)', ...typescale.labelLarge } } },
      MuiToggleButtonGroup: { styleOverrides: { root: { borderRadius: shape.full, overflow: 'hidden' } } },
    },
  });
}

export const theme: Theme & CssVarsTheme = build(L, D) as Theme & CssVarsTheme;
export const highContrastTheme: Theme & CssVarsTheme = build(LHC, DHC) as Theme & CssVarsTheme;
