// The CSS custom properties a brand seed sets, for one mode: both colour systems (the token CSS `--md-sys-color-*`, with its space-separated
// `-rgb` channels for Tailwind, and the MUI palette `--md-palette-*` every M3* component reads). One list, used by the browser when the
// theme changes (providers/ThemeScope) and by the server for the very first paint (brand-css.ts), so the two can never disagree.
import type { GeneratedScheme } from './hct';

const camel = (s: string) => s.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());

export function seedCssVars(set: GeneratedScheme): [string, string][] {
  const out: [string, string][] = [];
  const put = (name: string, value: string) => out.push([name, value]);
  for (const [token, hex] of Object.entries(set.hex)) {
    put(`--md-sys-color-${token}`, hex);
    if (set.rgb[token]) put(`--md-sys-color-${token}-rgb`, set.rgb[token]);
    put(`--md-palette-m3-${camel(token)}`, hex);
  }
  const h = set.hex;
  const channels = (hex: string) => set.rgb[Object.keys(h).find((k) => h[k] === hex) ?? ''] ?? '';
  for (const r of ['primary', 'secondary', 'tertiary', 'error']) {
    put(`--md-palette-${r}-main`, h[r]);
    put(`--md-palette-${r}-contrastText`, h[`on-${r}`]);
    put(`--md-palette-${r}-container`, h[`${r}-container`]);
    put(`--md-palette-${r}-onContainer`, h[`on-${r}-container`]);
    const ch = channels(h[r]);
    if (ch) put(`--md-palette-${r}-mainChannel`, ch);
  }
  put('--md-palette-background-default', h.surface);
  put('--md-palette-background-paper', h['surface-container-low']);
  put('--md-palette-text-primary', h['on-surface']);
  put('--md-palette-text-secondary', h['on-surface-variant']);
  put('--md-palette-divider', h['outline-variant']);
  return out;
}
