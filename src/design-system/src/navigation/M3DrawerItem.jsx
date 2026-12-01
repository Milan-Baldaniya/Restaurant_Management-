import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3FocusRing } from '../foundations/M3FocusRing.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3DrawerItem — the Navigation drawer's row pill.
   TARGET VERIFIED AGAINST THE .fig FIRST: **16** symbols — Selected(T/F) × State(Enabled/Hovered/
   Focused/Pressed) × Show icon(T/F), enumerated by scoped grep 2026-08-15 across three node bands
   (51593:5255…5285 · 52034:21342…21395 · 52084:39545…39580). No Disabled state in the file.

   ANATOMY (51593:5255): row pill 56 high radius 100 clipping, gap 12; state-layer pads
   16/24/16/16 with icon (icon 24, stars pair — state carried by SHAPE, #101) or 16/24/16/24
   without. Label 14/20 fills the row; a trailing badge LABEL (plain text, the file's "100+")
   right-aligns. Selected fills `secondary-container`, ink `on-secondary-container`
   (label rgb(74,68,89) ✓) and lifts weight to 600; unselected ink `on-surface-variant`
   (rgb(73,69,79) ✓) at 500. Width is container-stretched (the drawer's rows are 336).

   STATE LAYERS — standing ruling #143 (Checkbox precedent): token scale hover 8 / focus 10 /
   pressed 10. DISCREPANCY #284: the kit draws pressed at 12 and is INTERNALLY split on focus —
   .08 on the Show icon=True focused symbols (51593/52034 band) but .12 on Show icon=False
   (52084 band). Same call as #143: the token scale wins; logged, not re-opened per band.

   CLICK PHYSICS: the standing contract — layers on short2/standard, live-press short1 scale,
   pinned specimens never animate, reduced motion drops transitions only.
   STATUS: PROVEN expected on proof/nav/drawer-board.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const DRAWER_ITEM_MEASURED = {
  height: 56, radius: 100, gap: 12, icon: 24, padIcon: 16, padNoIcon: 24, padRight: 24,
  label: { size: 14, lh: 20, wSelected: 600, wUnselected: 500 },
  glyph: { selected: 'StarsFilled', unselected: 'Stars' }
};

export const DRAWER_ITEM_VARIANTS = [];
{
  const N = {
    'true:enabled:true': '51593:5255', 'false:enabled:true': '51593:5267', 'false:hovered:true': '51593:5285',
    'false:focused:true': '52034:21342', 'false:pressed:true': '52034:21354', 'true:hovered:true': '52034:21366',
    'true:focused:true': '52034:21383', 'true:pressed:true': '52034:21395',
    'false:enabled:false': '52084:39545', 'false:hovered:false': '52084:39550', 'false:focused:false': '52084:39555',
    'false:pressed:false': '52084:39560', 'true:enabled:false': '52084:39565', 'true:hovered:false': '52084:39570',
    'true:focused:false': '52084:39575', 'true:pressed:false': '52084:39580'
  };
  for (const k of Object.keys(N)) {
    const p = k.split(':');
    DRAWER_ITEM_VARIANTS.push({ node: N[k], selected: p[0] === 'true', state: p[1], showIcon: p[2] === 'true' });
  }
}

export function verifyDrawerItem() {
  const nodes = new Set(DRAWER_ITEM_VARIANTS.map((v) => v.node));
  const combos = new Set(DRAWER_ITEM_VARIANTS.map((v) => v.selected + ':' + v.state + ':' + v.showIcon));
  const ok = DRAWER_ITEM_VARIANTS.length === 16 && nodes.size === 16 && combos.size === 16 &&
    new Set(DRAWER_ITEM_VARIANTS.map((v) => v.state)).size === 4 &&
    new Set(DRAWER_ITEM_VARIANTS.map((v) => String(v.selected))).size === 2 &&
    new Set(DRAWER_ITEM_VARIANTS.map((v) => String(v.showIcon))).size === 2;
  return { ok, count: 16, uniqueNodes: nodes.size, bands: ['51593:5255…5285', '52034:21342…21395', '52084:39545…39580'] };
}

export function M3DrawerItem({
  state,
  selected = false,
  showIcon = true,
  badgeLabel,
  disabled = false,
  labelText = 'Label',
  icon,
  reducedMotion,
  onSelect,
  node,
  tabIndex,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const st = theme.m3.state, ts = theme.typography, v = theme.vars.palette.m3;
  const motion = theme.transitions;
  const m = DRAWER_ITEM_MEASURED;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const prefersReduced = React.useMemo(() => typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false, []);
  const reduced = reducedMotion == null ? prefersReduced : !!reducedMotion;

  const pinned = state != null;
  const live = pinned ? state
    : disabled ? 'enabled' : pressed ? 'pressed' : focused ? 'focused' : hovered ? 'hovered' : 'enabled';
  const layerInk = selected ? v.onSecondaryContainer : v.onSurface;
  const contentInk = selected ? v.onSecondaryContainer : v.onSurfaceVariant;
  const weight = selected ? m.label.wSelected : m.label.wUnselected;
  const layer = live === 'enabled' ? 0 : stateOpacity(live, st);
  const transitions = reduced ? undefined
    : 'background-color ' + motion.duration.short2 + 'ms ' + motion.easing.standard +
      ', transform ' + motion.duration.short1 + 'ms ' + motion.easing.standard;
  const pressScale = !reduced && !pinned && live === 'pressed' ? 'scale(0.98)' : undefined;

  return (
    <button
      type="button"
      aria-current={selected ? 'page' : undefined}
      aria-disabled={disabled ? 'true' : undefined}
      onClick={disabled || pinned ? undefined : onSelect}
      onPointerEnter={() => !pinned && setHovered(true)}
      onPointerLeave={() => !pinned && (setHovered(false), setPressed(false))}
      onPointerDown={() => !pinned && !disabled && setPressed(true)}
      onPointerUp={() => !pinned && setPressed(false)}
      onFocus={() => !pinned && setFocused(true)}
      onBlur={() => !pinned && setFocused(false)}
      tabIndex={tabIndex}
      data-m3-drawer-item={selected ? 'selected' : 'unselected'}
      data-m3-state={live}
      data-m3-show-icon={String(showIcon)}
      data-m3-node={node}
      style={{ appearance: 'none', border: 'none', margin: 0, position: 'relative', boxSizing: 'border-box',
        height: m.height, borderRadius: m.radius, overflow: 'visible', display: 'flex', alignItems: 'center',
        justifyContent: 'flex-start', gap: m.gap,
        padding: '0 ' + m.padRight + 'px 0 ' + (showIcon ? m.padIcon : m.padNoIcon) + 'px',
        backgroundColor: selected ? v.secondaryContainer : 'transparent',
        transition: transitions, transform: pressScale,
        cursor: disabled || pinned ? undefined : 'pointer', outline: 'none', color: contentInk, ...style }}
      {...rest}
    >
      <span data-m3-state-layer={live} style={{
        position: 'absolute', inset: 0, borderRadius: m.radius, pointerEvents: 'none', overflow: 'hidden',
        backgroundColor: stateLayerColor(layerInk, layer), transition: transitions }} />
      {showIcon && <span data-m3-drawer-icon="" aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: m.icon, height: m.icon, flexShrink: 0 }}>
        <M3Icon name={icon || (selected ? m.glyph.selected : m.glyph.unselected)} size={m.icon} />
      </span>}
      <span data-m3-drawer-label="" style={{ fontFamily: ts.fontFamily, fontSize: m.label.size,
        lineHeight: m.label.lh + 'px', fontWeight: weight, whiteSpace: 'nowrap', flexGrow: 1, textAlign: 'left' }}>{labelText}</span>
      {badgeLabel != null && <span data-m3-drawer-badge="" style={{ fontFamily: ts.fontFamily, fontSize: m.label.size,
        lineHeight: m.label.lh + 'px', fontWeight: weight, whiteSpace: 'nowrap', textAlign: 'right' }}>{badgeLabel}</span>}
      {live === 'focused' && <M3FocusRing radius={m.radius} over={selected ? 'secondaryContainer' : 'surface'} />}
    </button>
  );
}

export default M3DrawerItem;
