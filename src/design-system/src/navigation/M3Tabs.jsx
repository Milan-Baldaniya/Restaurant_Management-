import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3FocusRing } from '../foundations/M3FocusRing.jsx';
import { spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Tabs / M3Tab — the kit's Tabs family, COMPLETE: **50** symbols, 54563:40024…40422.
   TARGET VERIFIED AGAINST THE .fig FIRST:
   - 10 bar Configurations — Fixed|Scrollable × Primary|Secondary × Layout, NOT a cross product:
     Secondary ships NO Icon-only (12 would invent two symbols). Bar: 360 × (64 stacked | 48) ·
     `surface` · 1px Horizontal/Full-width Divider at the bottom · FIXED = equal-width tabs
     (3 × 120 in the read) · SCROLLABLE = hug-width tabs with the bar's pad-inline 52.
   - 5 item bands × Selected ×2 × State ×4 = 40, label + independent derivation AGREE:
     primary-stacked 56×64 (pad 10/8 gap 2) · primary-icon 56×48 (pad 12) · primary-label 48 high
     (pad 14) · secondary-label 48 high (state-layer pad 14/16) · secondary-inline 88×48 (row gap 8,
     pad 12/16). Every band's file order is Pressed, Focused, Hovered, Enabled — transcribed as-is.
   ANATOMY: PRIMARY indicator = 20×3 `primary` pill flush at the item's bottom (radius
   "100px 100px 0 0" on the icon bands, r100 full on the label-only band — verbatim); SECONDARY
   indicator = full-width 2px `primary` bar at the bottom. Label 14/20 w500, letter-spacing 0.1.
   Icon 24 (`stars` / `stars_filled` pair). Badge slot ships hidden.
   STATE TABLE (file-read): primary SELECTED ink `primary`, layers derive from primary
   (rgba(103,80,164, .08/.12/.12)); every other cell layers on-surface; UNSELECTED enabled label is
   `on-surface-variant` (73,69,79) PROMOTING to `on-surface` (29,27,32) on hover/focus/press — a
   real ink change, encoded. Alphas → #143/#284 token scale (.08/.10/.10), the kit's .12s noted.
   Focused draws M3FocusRing. Secondary selected label is `on-surface`.
   MOTION (full, per the plan): the bar draws ONE indicator and slides it between tabs on the
   motion tokens (position + width interpolate); prefers-reduced-motion snaps.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const TABS_MEASURED = {
  bar: { width: 360, hStacked: 64, h: 48, scrollPad: 52, divider: 1 },
  item: { stackedW: 56, stackedH: 64, iconW: 56, h: 48, inlineW: 88,
    padStacked: '10px 0px 8px 0px', gapStacked: 2, gapInline: 8, layerPadX: 16 },
  label: { size: 14, line: 20, weight: 500, ls: '0.1px' },
  icon: 24,
  indicator: { pillW: 20, pillH: 3, underline: 2 }
};

export const TAB_BANDS = ['primary-stacked', 'primary-icon', 'primary-label', 'secondary-label', 'secondary-inline'];

export const TABS_BAR_VARIANTS = [
  { node: '54563:40024', configuration: 'fixed', style: 'secondary', layout: 'label-icon' },
  { node: '54563:40032', configuration: 'scrollable', style: 'secondary', layout: 'label-icon' },
  { node: '54563:40047', configuration: 'fixed', style: 'secondary', layout: 'label' },
  { node: '54563:40055', configuration: 'scrollable', style: 'secondary', layout: 'label' },
  { node: '54563:40070', configuration: 'fixed', style: 'primary', layout: 'icon' },
  { node: '54563:40078', configuration: 'scrollable', style: 'primary', layout: 'icon' },
  { node: '54563:40093', configuration: 'fixed', style: 'primary', layout: 'label-icon' },
  { node: '54563:40101', configuration: 'scrollable', style: 'primary', layout: 'label-icon' },
  { node: '54563:40116', configuration: 'fixed', style: 'primary', layout: 'label' },
  { node: '54563:40124', configuration: 'scrollable', style: 'primary', layout: 'label' }
];

export const TAB_ITEM_VARIANTS = [];
{
  /* File order per band: Selected=True P,F,H,E then Selected=False P,F,H,E — transcribed as-is. */
  const BANDS = {
    'primary-stacked': [40143, 40153, 40162, 40171, 40180, 40188, 40195, 40202],
    'primary-icon': [40210, 40219, 40227, 40235, 40243, 40250, 40256, 40262],
    'primary-label': [40269, 40277, 40284, 40291, 40298, 40304, 40309, 40314],
    'secondary-label': [40320, 40327, 40333, 40339, 40345, 40351, 40356, 40361],
    'secondary-inline': [40367, 40376, 40384, 40392, 40400, 40408, 40415, 40422]
  };
  const ORDER = [[true, 'pressed'], [true, 'focused'], [true, 'hovered'], [true, 'enabled'],
    [false, 'pressed'], [false, 'focused'], [false, 'hovered'], [false, 'enabled']];
  for (const band of Object.keys(BANDS)) {
    BANDS[band].forEach((n, i) => TAB_ITEM_VARIANTS.push({
      node: '54563:' + n, band, selected: ORDER[i][0], state: ORDER[i][1] }));
  }
}

export function verifyTabs() {
  const all = TABS_BAR_VARIANTS.map((v) => v.node).concat(TAB_ITEM_VARIANTS.map((v) => v.node));
  const nodes = new Set(all);
  const ok = TABS_BAR_VARIANTS.length === 10 && TAB_ITEM_VARIANTS.length === 40 && nodes.size === 50 &&
    !TABS_BAR_VARIANTS.some((v) => v.style === 'secondary' && v.layout === 'icon') &&
    new Set(TAB_ITEM_VARIANTS.map((v) => v.band)).size === 5 &&
    all.every((n) => { const x = Number(n.split(':')[1]); return x >= 40024 && x <= 40422; });
  return { ok, count: 50, uniqueNodes: nodes.size, frame: '54563:40024…40422', bars: 10, items: 40,
    noSecondaryIconOnly: true };
}

const bandOf = (style, layout) => style === 'primary'
  ? (layout === 'label-icon' ? 'primary-stacked' : layout === 'icon' ? 'primary-icon' : 'primary-label')
  : (layout === 'label-icon' ? 'secondary-inline' : 'secondary-label');

function useInks(theme, band, selected, live) {
  const v = theme.vars.palette.m3;
  const primaryStyle = band.indexOf('primary') === 0;
  const layerBase = selected && primaryStyle ? v.primary : v.onSurface;
  const layer = stateLayerColor(layerBase, stateOpacity(live, theme.m3.state));
  /* the file's ink promotion: unselected enabled = on-surface-variant, interactive = on-surface */
  const ink = selected
    ? (primaryStyle ? v.primary : v.onSurface)
    : (live === 'enabled' ? v.onSurfaceVariant : v.onSurface);
  return { layer, ink };
}

/* One tab. Standalone it draws its own indicator; inside M3Tabs the bar draws the moving one. */
export function M3Tab({
  band = 'primary-stacked',
  selected = false,
  state,
  label = 'Tab',
  icon,
  ownIndicator = true,
  onClick,
  tabIndex,
  node,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const m = TABS_MEASURED;
  const [auto, setAuto] = React.useState('enabled');
  const live = state != null ? state : auto;
  const pinned = state != null;
  const { layer, ink } = useInks(theme, band, selected, live);
  const stacked = band === 'primary-stacked';
  const primaryStyle = band.indexOf('primary') === 0;
  const hasIcon = band !== 'primary-label' && band !== 'secondary-label';
  const hasLabel = band !== 'primary-icon';
  const glyph = icon || (selected ? 'StarsFilled' : 'Stars');
  const width = stacked || band === 'primary-icon' ? m.item.stackedW : undefined;
  const height = stacked ? m.item.stackedH : m.item.h;
  const ind = primaryStyle
    ? { width: m.indicator.pillW, height: m.indicator.pillH,
        borderRadius: band === 'primary-label' ? 100 : '100px 100px 0px 0px',
        left: '50%', transform: 'translateX(-50%)' }
    : { left: 0, right: 0, height: m.indicator.underline };
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected ? 'true' : 'false'}
      aria-label={hasLabel ? undefined : label}
      tabIndex={tabIndex != null ? tabIndex : pinned ? -1 : 0}
      onClick={onClick}
      onPointerEnter={() => !pinned && setAuto('hovered')}
      onPointerLeave={() => !pinned && setAuto('enabled')}
      onPointerDown={() => !pinned && setAuto('pressed')}
      onPointerUp={() => !pinned && setAuto('hovered')}
      onFocus={() => !pinned && setAuto('focused')}
      onBlur={() => !pinned && setAuto('enabled')}
      data-m3-tab={band}
      data-m3-selected={selected ? 'true' : 'false'}
      data-m3-state={live}
      data-m3-node={node}
      style={{ position: 'relative', boxSizing: 'border-box', border: 'none', margin: 0,
        width, minWidth: width, height, padding: '0 ' + m.item.layerPadX + 'px',
        background: layer === 'transparent' ? 'none' : layer,
        cursor: pinned ? undefined : 'pointer', outline: 'none', overflow: 'hidden',
        display: 'flex', flexDirection: stacked ? 'column' : 'row',
        gap: stacked ? m.item.gapStacked : m.item.gapInline,
        alignItems: 'center', justifyContent: 'center',
        fontFamily: theme.typography.fontFamily, color: ink, flexShrink: 0, ...style }}
      {...rest}
    >
      {hasIcon && <M3Icon name={glyph} size={m.icon} />}
      {hasLabel && <span data-m3-tab-label="" style={{ fontSize: m.label.size, lineHeight: m.label.line + 'px',
        fontWeight: m.label.weight, letterSpacing: m.label.ls, whiteSpace: 'nowrap' }}>{label}</span>}
      {ownIndicator && selected && <span data-m3-tab-indicator="" style={{ position: 'absolute', bottom: 0,
        backgroundColor: v.primary, ...ind }} />}
      <M3FocusRing visible={live === 'focused'} radius={theme.m3.shape.extraSmall} over="surface" inset={2} />
    </button>
  );
}

export function M3Tabs({
  configuration = 'fixed',
  variant: barStyle = 'primary',
  layout = 'label-icon',
  tabs = ['Tab 1', 'Tab 2', 'Tab 3'],
  selectedIndex,
  defaultIndex = 0,
  onChange,
  reducedMotion,
  ariaLabel = 'Tabs',
  node,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const motion = theme.transitions;
  const m = TABS_MEASURED;
  const band = bandOf(barStyle, layout);
  const stacked = band === 'primary-stacked';
  const pinned = selectedIndex != null;
  const [autoSel, setAutoSel] = React.useState(defaultIndex);
  const sel = pinned ? selectedIndex : autoSel;
  const prefersReduced = React.useMemo(() => typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false, []);
  const reduced = reducedMotion == null ? prefersReduced : !!reducedMotion;
  const rootRef = React.useRef(null);
  const [ind, setInd] = React.useState(null);

  const place = React.useCallback(() => {
    const root = rootRef.current; if (!root) return;
    const t = root.querySelectorAll('[role="tab"]')[sel]; if (!t) return;
    const rr = root.getBoundingClientRect(), tr = t.getBoundingClientRect();
    if (barStyle === 'primary') {
      setInd({ left: tr.left - rr.left + tr.width / 2 - m.indicator.pillW / 2, width: m.indicator.pillW });
    } else {
      setInd({ left: tr.left - rr.left, width: tr.width });
    }
  }, [sel, barStyle]);
  React.useLayoutEffect(place, [place, tabs.length]);

  const pick = (i) => { if (!pinned) setAutoSel(i); if (onChange) onChange(i); };
  const onKey = (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d || pinned) return;
    e.preventDefault();
    const n = (sel + d + tabs.length) % tabs.length;
    pick(n);
    const t = rootRef.current && rootRef.current.querySelectorAll('[role="tab"]')[n];
    if (t) t.focus();
  };
  /* Phase C residual (b) closed: the sliding indicator rides the spatialDefault SPRING per
     MOTION-MAP, not the old medium2 curve. */

  return (
    <div
      ref={rootRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={onKey}
      data-m3-tabs={configuration + '-' + barStyle + '-' + layout}
      data-m3-config={configuration}
      data-m3-style={barStyle}
      data-m3-layout={layout}
      data-m3-selected-index={sel}
      data-m3-node={node}
      style={{ position: 'relative', boxSizing: 'border-box', width: m.bar.width,
        height: stacked ? m.bar.hStacked : m.bar.h, backgroundColor: v.surface,
        display: 'flex', alignItems: 'stretch',
        paddingInline: configuration === 'scrollable' ? m.bar.scrollPad : 0,
        overflowX: configuration === 'scrollable' ? 'auto' : 'visible',
        scrollbarWidth: 'none', ...style }}
      {...rest}
    >
      {tabs.map((t, i) => (
        <M3Tab key={i} band={band} selected={i === sel} label={typeof t === 'string' ? t : t.label}
          icon={typeof t === 'object' ? t.icon : undefined}
          ownIndicator={false} onClick={() => pick(i)} tabIndex={i === sel ? 0 : -1}
          style={configuration === 'fixed' ? { flexGrow: 1, flexBasis: 0, minWidth: 0, width: 'auto' } : undefined} />
      ))}
      <span aria-hidden="true" data-m3-divider="" style={{ position: 'absolute', left: 0, right: 0, bottom: 0,
        height: m.bar.divider, backgroundColor: v.outlineVariant }} />
      {ind && <span data-m3-tabs-indicator="" style={{ position: 'absolute', bottom: 0,
        left: ind.left, width: ind.width,
        height: barStyle === 'primary' ? m.indicator.pillH : m.indicator.underline,
        borderRadius: barStyle === 'primary'
          ? (layout === 'label' ? 100 : '100px 100px 0px 0px') : 0,
        backgroundColor: v.primary,
        transition: reduced ? undefined : spatialTransition(theme, 'left', 'default') + ', ' + spatialTransition(theme, 'width', 'default') }} />}
    </div>
  );
}

export default M3Tabs;
