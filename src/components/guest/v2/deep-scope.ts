// The deep panel of the dish drawer (docs/menu/guest-v2-spec.md): a dark ground inside a light page, holding the option groups, the combo's "Included" block and
// the sold-out marks, which are written for the ordinary surfaces (`text-on-surface`, `bg-secondary-container`, MUI's primary radio...). Instead of copying them,
// everything inside a `DeepScope` is told that its colour roles mean something else: "surface" is the deep colour, "on-surface" is the cream, "primary" is the cream
// (a ticked radio is a cream dot on deep) and so on. The roles live in three families of CSS variables (the token CSS, its `-rgb` channels for Tailwind, and the MUI
// palette: theme/seed-vars.ts), so this sets all three on one element. PURE: the tones in, an object of variables out (the unit tests run it with node's type stripping).
import type { ExtraTones } from '../../../design-system/theme/hct.ts';

/** "#aabbcc" as the space-separated channels Tailwind's `rgb(var(--x-rgb) / <alpha-value>)` and MUI's `mainChannel` read: "170 187 204". */
export function channelsOf(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

const camel = (s: string) => s.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());

/** Which tone each colour role means inside a deep panel (every role the option components and their MUI parts read). */
export function deepRoles(t: ExtraTones): Record<string, string> {
  return {
    surface: t.deep,
    background: t.deep,
    'surface-dim': t.deep,
    'surface-bright': t.deepRaised,
    'surface-container-lowest': t.deep,
    'surface-container-low': t.deep,
    'surface-container': t.deep,
    'surface-container-high': t.deepRaised,
    // The "Optional" chip (muted text on this): the muted text reads 4.5 : 1 on the deep colour, not on the raised one, so the chip is flat.
    'surface-container-highest': t.deep,
    'surface-variant': t.deepRaised,
    'on-surface': t.onDeep,
    'on-background': t.onDeep,
    'on-surface-variant': t.onDeepMuted,
    outline: t.onDeepMuted,
    'outline-variant': t.deepRaised,
    // A ticked radio or checkbox, a text button: cream on deep, and what is written on a cream fill is deep.
    primary: t.onDeep,
    'on-primary': t.deep,
    'primary-container': t.deepRaised,
    'on-primary-container': t.onDeep,
    // The "Required" chip: cream text on the raised deep.
    secondary: t.onDeep,
    'on-secondary': t.deep,
    'secondary-container': t.deepRaised,
    'on-secondary-container': t.onDeep,
    'inverse-surface': t.onDeep,
    'inverse-on-surface': t.deep,
  };
}

/** The variables of one `DeepScope`: the roles in all three families, plus the MUI palette entries that are derived from them. */
export function deepScopeVars(t: ExtraTones): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [role, hex] of Object.entries(deepRoles(t))) {
    vars[`--md-sys-color-${role}`] = hex;
    vars[`--md-sys-color-${role}-rgb`] = channelsOf(hex);
    vars[`--md-palette-m3-${camel(role)}`] = hex;
  }
  vars['--md-palette-primary-main'] = t.onDeep;
  vars['--md-palette-primary-contrastText'] = t.deep;
  vars['--md-palette-primary-mainChannel'] = channelsOf(t.onDeep);
  vars['--md-palette-primary-container'] = t.deepRaised;
  vars['--md-palette-primary-onContainer'] = t.onDeep;
  vars['--md-palette-background-default'] = t.deep;
  vars['--md-palette-background-paper'] = t.deep;
  vars['--md-palette-text-primary'] = t.onDeep;
  vars['--md-palette-text-secondary'] = t.onDeepMuted;
  vars['--md-palette-divider'] = t.deepRaised;
  return vars;
}
