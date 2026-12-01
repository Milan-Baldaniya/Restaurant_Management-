import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3FocusRing } from '../foundations/M3FocusRing.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Toolbar / M3ToolbarItem — the Toolbars family, GENERATION A (Color=Standard | Vibrant):
   **56** symbols — 6 bar Configurations + 6 item bands × states — enumerated from the file
   (58467 bars · 58027 enabled / 58694 interaction states). Generation B (the 58823 Elevation set,
   83 symbols) is its own run per the LEDGER.

   BARS (file-read): FLOATING = 168×64 (H) / 64×168 (V) · r32 · pad 12/8 (V: 8/12) · gap 4 ·
   level-3 shadow (HC swaps for the outline hairline). DOCKED = 412×64 · square · pad 12/16 · no
   shadow · HORIZONTAL ONLY (Docked×Vertical does not exist — 6 bars, not 8). Fills: Standard =
   `surface-container` (243,237,247 ✓) · Vibrant = `primary-container` (234,221,255 ✓).

   ITEM BANDS (6 = kind ×3 × color ×2, classification label + derivation AGREE):
   - icon button (unselected-only, State ×5): 48 target · 40 r100 content · 24 glyph.
   - icon toggle (Selected ×2 × State ×5): same body; SELECTED fills.
   - label toggle (Selected ×2 × State ×5): 40-high r100 pill · pad 10/16 · gap 8 · label 14/20
     w500 ls .1 · optional 20 glyph.
   INKS (file-read): Standard unselected `on-surface-variant` (73,69,79 ✓); Vibrant unselected
   `on-primary-container` (79,55,138 ✓). SELECTED: Standard = `secondary-container` fill +
   `on-secondary-container` ink (232,222,248 / 74,68,89 ✓); Vibrant = `surface-container` fill +
   `on-surface` ink (243,237,247 / 29,27,32 ✓) — the vibrant selection LIGHTENS to neutral rather
   than deepening; worth stating because it is the reverse of the standard pattern.
   States: token-scale layers on the CONTENT ink (#143/#284); focused draws M3FocusRing; disabled
   content .38, selected fill on-surface .12 (standing rule).
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const TOOLBAR_MEASURED = {
  floating: { main: 168, cross: 64, radius: 32, padMain: 8, padCross: 12, gap: 4 },
  docked: { width: 412, height: 64, padX: 16, padY: 12 },
  item: { target: 48, content: 40, radius: 100, icon: 24, labelIcon: 20, padX: 16, padY: 10, gap: 8,
    label: { size: 14, line: 20, weight: 500, ls: '0.1px' } }
};

export const TOOLBAR_BAR_VARIANTS = [
  { node: '58467:8210', configuration: 'floating', orientation: 'horizontal', color: 'standard' },
  { node: '58467:8235', configuration: 'docked', orientation: 'horizontal', color: 'standard' },
  { node: '58467:8260', configuration: 'floating', orientation: 'horizontal', color: 'vibrant' },
  { node: '58467:8285', configuration: 'docked', orientation: 'horizontal', color: 'vibrant' },
  { node: '58467:8325', configuration: 'floating', orientation: 'vertical', color: 'standard' },
  { node: '58467:8350', configuration: 'floating', orientation: 'vertical', color: 'vibrant' }
];

export const TOOLBAR_ITEM_VARIANTS = [];
{
  /* (node, state) transcribed pairwise from the file — several bands are NOT in E,H,F,P,D order. */
  const BANDS = {
    'standard:icon-button': { null: [['58027:76096', 'enabled'], ['58694:34214', 'hovered'], ['58694:34219', 'focused'], ['58694:34224', 'pressed'], ['58694:34229', 'disabled']] },
    'standard:icon-toggle': {
      false: [['58027:76099', 'enabled'], ['58694:33833', 'hovered'], ['58694:33853', 'focused'], ['58694:33838', 'pressed'], ['58694:33843', 'disabled']],
      true: [['58027:76101', 'enabled'], ['58694:33858', 'hovered'], ['58694:33863', 'focused'], ['58694:33868', 'pressed'], ['58694:33873', 'disabled']] },
    'standard:label-toggle': {
      false: [['58027:76104', 'enabled'], ['58694:33664', 'hovered'], ['58694:33671', 'focused'], ['58694:33678', 'pressed'], ['58694:33684', 'disabled']],
      true: [['58027:76106', 'enabled'], ['58694:33690', 'hovered'], ['58694:33696', 'focused'], ['58694:33702', 'pressed'], ['58694:33708', 'disabled']] },
    'vibrant:icon-button': { null: [['58027:76199', 'enabled'], ['58694:35500', 'hovered'], ['58694:35510', 'focused'], ['58694:35520', 'pressed'], ['58694:35530', 'disabled']] },
    'vibrant:icon-toggle': {
      false: [['58027:76202', 'enabled'], ['58694:35029', 'hovered'], ['58694:35049', 'focused'], ['58694:35069', 'pressed'], ['58694:35089', 'disabled']],
      true: [['58027:76204', 'enabled'], ['58694:35031', 'hovered'], ['58694:35051', 'focused'], ['58694:35071', 'pressed'], ['58694:35091', 'disabled']] },
    'vibrant:label-toggle': {
      false: [['58027:76207', 'enabled'], ['58694:34874', 'hovered'], ['58694:34898', 'focused'], ['58694:34886', 'pressed'], ['58694:34892', 'disabled']],
      true: [['58027:76209', 'enabled'], ['58694:34904', 'hovered'], ['58694:34910', 'focused'], ['58694:34916', 'pressed'], ['58694:34922', 'disabled']] }
  };
  for (const key of Object.keys(BANDS)) {
    const p = key.split(':');
    for (const sel of Object.keys(BANDS[key])) {
      BANDS[key][sel].forEach(([node, state]) => TOOLBAR_ITEM_VARIANTS.push({
        node, color: p[0], kind: p[1], selected: sel === 'null' ? null : sel === 'true', state }));
    }
  }
}

export function verifyToolbar() {
  const all = TOOLBAR_BAR_VARIANTS.map((v) => v.node).concat(TOOLBAR_ITEM_VARIANTS.map((v) => v.node));
  const nodes = new Set(all);
  const ok = TOOLBAR_BAR_VARIANTS.length === 6 && TOOLBAR_ITEM_VARIANTS.length === 50 && nodes.size === 56 &&
    !TOOLBAR_BAR_VARIANTS.some((v) => v.configuration === 'docked' && v.orientation === 'vertical') &&
    new Set(TOOLBAR_ITEM_VARIANTS.map((v) => v.color + ':' + v.kind)).size === 6;
  return { ok, count: 56, uniqueNodes: nodes.size, frames: '58467 bars · 58027/58694 blocks',
    bars: 6, items: 50, noDockedVertical: true, generationB: '58823 — its own run (LEDGER)' };
}

export function M3ToolbarItem({
  kind = 'icon-button',
  color = 'standard',
  selected,
  state,
  label = 'Label',
  icon,
  showIcon = true,
  onClick,
  node,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const m = TOOLBAR_MEASURED.item;
  const [auto, setAuto] = React.useState('enabled');
  const pinned = state != null;
  const live = pinned ? state : auto;
  const isDisabled = live === 'disabled';
  const isToggle = kind !== 'icon-button';
  const isSel = isToggle && !!selected;
  /* Selection role table — generation A ('standard' | 'vibrant') plus generation B's three block
     groups (#293: their selection chips are the FIXED roles — secondary-fixed-dim/on-secondary-fixed
     exact at 204,194,220 / 29,25,43 and tertiary-fixed-dim/on-tertiary-fixed exact at 239,184,200 /
     49,17,29; the stray green/blue icon literals in those bands are stale and overruled by the
     labels' exact on-role values). Unselected ink: on-surface-variant everywhere except vibrant's
     on-primary-container. */
  const ROLE = {
    standard: { fill: v.secondaryContainer, ink: v.onSecondaryContainer, unsel: v.onSurfaceVariant, over: 'secondaryContainer', overUnsel: 'surface' },
    vibrant: { fill: v.surfaceContainer, ink: v.onSurface, unsel: v.onPrimaryContainer, over: 'surfaceVariant', overUnsel: 'primaryContainer' },
    'fixed-secondary': { fill: v.secondaryFixedDim, ink: v.onSecondaryFixed, unsel: v.onSurfaceVariant, over: 'secondaryContainer', overUnsel: 'surface' },
    'fixed-tertiary': { fill: v.tertiaryFixedDim, ink: v.onTertiaryFixed, unsel: v.onSurfaceVariant, over: 'tertiaryContainer', overUnsel: 'surface' },
    'container-secondary': { fill: v.secondaryContainer, ink: v.onSecondaryContainer, unsel: v.onSurfaceVariant, over: 'secondaryContainer', overUnsel: 'surface' }
  };
  const role = ROLE[color] || ROLE.standard;
  const ink = isDisabled ? 'color-mix(in srgb, ' + v.onSurface + ' 38%, transparent)'
    : isSel ? role.ink : role.unsel;
  const fill = !isSel ? 'transparent'
    : isDisabled ? 'color-mix(in srgb, ' + v.onSurface + ' 12%, transparent)'
    : role.fill;
  const layer = stateLayerColor(isDisabled ? 'transparent' : ink, stateOpacity(live, theme.m3.state));
  const labelKind = kind === 'label-toggle';
  const glyph = icon || 'StarsFilled';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isDisabled}
      aria-pressed={isToggle ? (isSel ? 'true' : 'false') : undefined}
      onPointerEnter={() => !pinned && setAuto('hovered')}
      onPointerLeave={() => !pinned && setAuto('enabled')}
      onPointerDown={() => !pinned && setAuto('pressed')}
      onPointerUp={() => !pinned && setAuto('hovered')}
      onFocus={() => !pinned && setAuto('focused')}
      onBlur={() => !pinned && setAuto('enabled')}
      data-m3-toolbar-item={kind}
      data-m3-color={color}
      data-m3-selected={isToggle ? String(isSel) : undefined}
      data-m3-state={live}
      data-m3-node={node}
      style={{ boxSizing: 'border-box', height: m.target, minWidth: labelKind ? undefined : m.target,
        padding: labelKind ? '4px 0' : 0, border: 'none', background: 'none', outline: 'none',
        cursor: pinned || isDisabled ? undefined : 'pointer',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, ...style }}
      {...rest}
    >
      <span data-m3-item-content="" style={{ position: 'relative', boxSizing: 'border-box',
        height: m.content, borderRadius: m.radius,
        width: labelKind ? undefined : m.content,
        paddingInline: labelKind ? m.padX : 0, paddingBlock: labelKind ? m.padY : 0,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: labelKind ? m.gap : 0,
        backgroundColor: fill,
        backgroundImage: layer !== 'transparent' ? 'linear-gradient(' + layer + ', ' + layer + ')' : undefined,
        color: ink, fontFamily: theme.typography.fontFamily,
        fontSize: m.label.size, lineHeight: m.label.line + 'px', fontWeight: m.label.weight,
        letterSpacing: m.label.ls, whiteSpace: 'nowrap' }}>
        {(!labelKind || showIcon) && <M3Icon name={glyph} size={labelKind ? m.labelIcon : m.icon} />}
        {labelKind && label}
        <M3FocusRing visible={live === 'focused'} radius={m.radius}
          over={isSel ? role.over : role.overUnsel} />
      </span>
    </button>
  );
}

export function M3Toolbar({
  configuration = 'floating',
  orientation = 'horizontal',
  color = 'standard',
  reducedMotion,
  ariaLabel = 'Toolbar',
  node,
  style,
  children,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const m = TOOLBAR_MEASURED;
  const hc = theme.m3.highContrast;
  const floating = configuration === 'floating';
  const horizontal = orientation === 'horizontal';
  const fill = color === 'vibrant' ? v.primaryContainer : v.surfaceContainer;
  return (
    <div
      role="toolbar"
      aria-label={ariaLabel}
      aria-orientation={horizontal ? undefined : 'vertical'}
      data-m3-toolbar={configuration + '-' + orientation + '-' + color}
      data-m3-config={configuration}
      data-m3-orientation={orientation}
      data-m3-color={color}
      data-m3-node={node}
      style={{ boxSizing: 'border-box',
        ...(floating
          ? { borderRadius: m.floating.radius,
              /* the cross axis is FIXED 64 — the 48 targets overhang the 12 dp padding (the file's
                 own slots do; the visible 40 content circles are what the padding meters). */
              ...(horizontal
                ? { minWidth: m.floating.main, width: 'fit-content', height: m.floating.cross }
                : { minHeight: m.floating.main, height: 'fit-content', width: m.floating.cross }),
              padding: horizontal
                ? m.floating.padCross + 'px ' + m.floating.padMain + 'px'
                : m.floating.padMain + 'px ' + m.floating.padCross + 'px',
              boxShadow: hc ? 'none' : theme.shadows[3],
              outline: hc ? '1px solid ' + v.outline : 'none' }
          : { width: m.docked.width, height: m.docked.height,
              padding: m.docked.padY + 'px ' + m.docked.padX + 'px' }),
        backgroundColor: fill,
        display: 'flex', flexDirection: horizontal ? 'row' : 'column',
        gap: m.floating.gap, alignItems: 'center',
        justifyContent: floating ? 'center' : 'space-between', ...style }}
      {...rest}
    >
      {children}
    </div>
  );
}

export default M3Toolbar;

/* ── GENERATION B — the Elevation set (58823, 83 symbols) ─────────────────────────────────────────
   BARS: a full-pill r72 toolbar (FIXED 72 cross · pad 12 · gap 4 · content slots 48) with a 56
   FAB COMPANION beside it at gap 8 (the file's specimens are 292×72 = 228 pill + 8 + 56 FAB).
   The Elevation axis names the PILL'S FILL — surface-container | high | highest |
   tertiary-container — NOT a shadow; none is drawn.
   ITEM GROUPS (3 × [icon-button ×5 · icon-toggle ×10 · label-toggle ×10] = 75): each group's
   selection chip is a different role — fixed-secondary (secondary-fixed-dim / on-secondary-fixed),
   fixed-tertiary (tertiary-fixed-dim / on-tertiary-fixed), container-secondary
   (secondary-container / on-secondary-container). #293: the bands' stray green/blue icon literals
   (15,82,35 · 0,29,53 · 0,74,119) are stale; the labels' EXACT fixed on-role values settle the
   identity. Item anatomy is generation A's blocks verbatim (M3ToolbarItem carries the roles). */

export const ELEVATION_TOOLBAR_MEASURED = {
  cross: 72, radius: 72, pad: 12, gap: 4, fabGap: 8, fab: 56, minMain: 228
};

export const ELEVATION_BAR_VARIANTS = [
  { node: '58823:1689', elevation: 'surface-container', orientation: 'horizontal' },
  { node: '58823:1698', elevation: 'surface-container-high', orientation: 'horizontal' },
  { node: '58823:1707', elevation: 'surface-container-highest', orientation: 'horizontal' },
  { node: '58823:1716', elevation: 'tertiary-container', orientation: 'horizontal' },
  { node: '58823:1725', elevation: 'surface-container', orientation: 'vertical' },
  { node: '58823:1734', elevation: 'surface-container-high', orientation: 'vertical' },
  { node: '58823:1743', elevation: 'surface-container-highest', orientation: 'vertical' },
  { node: '58823:1752', elevation: 'tertiary-container', orientation: 'vertical' }
];

export const ELEVATION_ITEM_VARIANTS = [];
{
  /* (node, state) pairwise — the Selected=True label-toggle bands run E,F,P,D,H (Hovered LAST). */
  const G = {
    'fixed-secondary': {
      'icon-button': { null: [[1764, 'enabled'], [1768, 'hovered'], [1772, 'focused'], [1777, 'pressed'], [1782, 'disabled']] },
      'icon-toggle': { false: [[1787, 'enabled'], [1791, 'hovered'], [1795, 'focused'], [1800, 'pressed'], [1805, 'disabled']],
        true: [[1809, 'enabled'], [1813, 'hovered'], [1817, 'focused'], [1822, 'pressed'], [1827, 'disabled']] },
      'label-toggle': { false: [[1832, 'enabled'], [1837, 'hovered'], [1842, 'focused'], [1848, 'pressed'], [1854, 'disabled']],
        true: [[1859, 'enabled'], [1864, 'focused'], [1870, 'pressed'], [1876, 'disabled'], [1881, 'hovered']] }
    },
    'fixed-tertiary': {
      'icon-button': { null: [[1888, 'enabled'], [1892, 'hovered'], [1896, 'focused'], [1901, 'pressed'], [1906, 'disabled']] },
      'icon-toggle': { false: [[1911, 'enabled'], [1915, 'hovered'], [1919, 'focused'], [1924, 'pressed'], [1929, 'disabled']],
        true: [[1933, 'enabled'], [1937, 'hovered'], [1941, 'focused'], [1946, 'pressed'], [1951, 'disabled']] },
      'label-toggle': { false: [[1956, 'enabled'], [1961, 'hovered'], [1966, 'focused'], [1972, 'pressed'], [1978, 'disabled']],
        true: [[1983, 'enabled'], [1988, 'focused'], [1994, 'pressed'], [2000, 'disabled'], [2005, 'hovered']] }
    },
    'container-secondary': {
      'icon-button': { null: [[2014, 'enabled'], [2018, 'hovered'], [2022, 'focused'], [2027, 'pressed'], [2032, 'disabled']] },
      'icon-toggle': { false: [[2037, 'enabled'], [2041, 'hovered'], [2045, 'focused'], [2050, 'pressed'], [2055, 'disabled']],
        true: [[2059, 'enabled'], [2063, 'hovered'], [2067, 'focused'], [2072, 'pressed'], [2077, 'disabled']] },
      'label-toggle': { false: [[2082, 'enabled'], [2087, 'hovered'], [2092, 'focused'], [2098, 'pressed'], [2104, 'disabled']],
        true: [[2109, 'enabled'], [2114, 'focused'], [2120, 'pressed'], [2126, 'disabled'], [2131, 'hovered']] }
    }
  };
  for (const group of Object.keys(G)) for (const kind of Object.keys(G[group])) for (const sel of Object.keys(G[group][kind])) {
    G[group][kind][sel].forEach(([n, state]) => ELEVATION_ITEM_VARIANTS.push({
      node: '58823:' + n, group, kind, selected: sel === 'null' ? null : sel === 'true', state }));
  }
}

export function verifyElevationToolbar() {
  const all = ELEVATION_BAR_VARIANTS.map((v) => v.node).concat(ELEVATION_ITEM_VARIANTS.map((v) => v.node));
  const nodes = new Set(all);
  const ok = ELEVATION_BAR_VARIANTS.length === 8 && ELEVATION_ITEM_VARIANTS.length === 75 && nodes.size === 83 &&
    new Set(ELEVATION_BAR_VARIANTS.map((v) => v.elevation)).size === 4 &&
    new Set(ELEVATION_ITEM_VARIANTS.map((v) => v.group)).size === 3 &&
    all.every((n) => { const x = Number(n.split(':')[1]); return x >= 1689 && x <= 2131; });
  return { ok, count: 83, uniqueNodes: nodes.size, frame: '58823:1689…2131', bars: 8, items: 75 };
}

export function M3ElevationToolbar({
  elevation = 'surface-container',
  orientation = 'horizontal',
  fab,
  ariaLabel = 'Toolbar',
  node,
  style,
  children,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const m = ELEVATION_TOOLBAR_MEASURED;
  const horizontal = orientation === 'horizontal';
  const FILL = {
    'surface-container': v.surfaceContainer,
    'surface-container-high': v.surfaceContainerHigh,
    'surface-container-highest': v.surfaceContainerHighest,
    'tertiary-container': v.tertiaryContainer
  };
  return (
    <div data-m3-elevation-toolbar={elevation + '-' + orientation}
      data-m3-elevation={elevation} data-m3-orientation={orientation} data-m3-node={node}
      style={{ display: 'flex', flexDirection: horizontal ? 'row' : 'column',
        alignItems: 'center', gap: m.fabGap, width: 'fit-content', ...style }}
      {...rest}
    >
      <div role="toolbar" aria-label={ariaLabel}
        aria-orientation={horizontal ? undefined : 'vertical'}
        data-m3-elevation-pill=""
        style={{ boxSizing: 'border-box', borderRadius: m.radius,
          ...(horizontal
            ? { height: m.cross, minWidth: m.minMain, width: 'fit-content' }
            : { width: m.cross, minHeight: m.minMain, height: 'fit-content' }),
          padding: m.pad, backgroundColor: FILL[elevation] || v.surfaceContainer,
          display: 'flex', flexDirection: horizontal ? 'row' : 'column',
          gap: m.gap, alignItems: 'center', justifyContent: 'center' }}>
        {children}
      </div>
      {fab}
    </div>
  );
}

