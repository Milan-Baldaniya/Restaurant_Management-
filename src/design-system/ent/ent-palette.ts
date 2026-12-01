/* Enterprise M3 (Ent layer) — reference colour values.
   Ported verbatim from the source's mui/mui-m3-theme.js ("Layer 1 ... the ONLY place hex values appear").
   This is the one file in src/design-system/ent/ that holds colour literals, by design: ent-theme.ts, every Ent*
   component and every card read theme.vars.palette.* / var(--md-palette-*) and never a literal.
   The Ent layer is a SEPARATE system from the M3* library: nothing here is shared with @/design-system/theme. */

export type EntRoleMap = Record<string, string>;

export const L: EntRoleMap = {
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

export const D: EntRoleMap = {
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

export const LHC: EntRoleMap = {
  ...L,
  primary: '#27174E', primaryContainer: '#493971', onPrimaryContainer: '#FFFFFF',
  secondary: '#27174E', secondaryContainer: '#493971', onSecondaryContainer: '#FFFFFF',
  tertiary: '#420E24', tertiaryContainer: '#6B2F45', onTertiaryContainer: '#FFFFFF',
  error: '#440F0E', errorContainer: '#6E2F2C', onErrorContainer: '#FFFFFF',
  surface: '#FDF7FF', onSurface: '#000000', onSurfaceVariant: '#25232B',
  outline: '#45414A', outlineVariant: '#45414A', inversePrimary: '#F1E8FF',
};

export const DHC: EntRoleMap = {
  ...D,
  primary: '#FFF9FF', onPrimary: '#000000', primaryContainer: '#D3C1FF', onPrimaryContainer: '#000000',
  secondary: '#FFF9FF', onSecondary: '#000000', secondaryContainer: '#D3C1FF', onSecondaryContainer: '#000000',
  tertiary: '#FFF9F9', onTertiary: '#000000', tertiaryContainer: '#FFB7CD', onTertiaryContainer: '#000000',
  error: '#FFF9F9', onError: '#000000', errorContainer: '#FFB9B3', onErrorContainer: '#000000',
  onSurface: '#FFFFFF', onSurfaceVariant: '#FFF9FF', outline: '#CEC8D4', outlineVariant: '#CEC8D4',
  inversePrimary: '#2F2056',
};

/** The M3 elevation shadow colour at a given alpha (the source writes black at 0.30 / 0.15). */
export const shadowTone = (alpha: number): string => 'rgb(0 0 0 / ' + alpha + ')';
