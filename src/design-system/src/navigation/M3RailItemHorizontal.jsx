import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3FocusRing } from '../foundations/M3FocusRing.jsx';
import { M3Badge } from '../communication/M3Badge.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3RailItemHorizontal — `Building Blocks/Navigation rail/Horizontal nav item`, the EXPANDED rail's
   pill row.
   TARGET VERIFIED AGAINST THE .fig FIRST: **24** symbols, 58016:36558…36665 — State(Enabled/Hovered/
   Focused/Pressed) × Badge(None/Small/Large) × Selected(T/F), verified complete by scoped grep
   (LEDGER 2026-08-15). Ownership PROVEN: TypeDockedAlignmentTopNav4's NavItem06/NavItem10 instance
   exactly this block.

   ANATOMY (36558): row pill, 56 high, radius 100, clipping; inner state layer padded 16 all round
   with gap 8; icon 24 (the same stars_filled/stars pair as the vertical item — state carried by
   SHAPE, #101); label 14/20 w500 `on-surface-variant` (unselected). Selection fills the pill
   `secondary-container` and swaps ink to `on-secondary-container` (the vertical item's proven table,
   same block family). Badge Small = dot beside the label; Large = the count badge.
   Width is content-sized (the 99 specimen is one word); the expanded rail stretches items.

   CLICK PHYSICS: the standing contract — layers on short2/standard, live-press short1 scale, pinned
   specimens never animate, reduced motion drops transitions only. `aria-label` fallback is not needed:
   the label text is always rendered (this block has no Show-label axis).
   STATUS: PROVEN 2026-08-15 on the expanded-rail board (24/24, four modes, I7/I8 full).
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const RAIL_ITEM_H_MEASURED = {
  height: 56, radius: 100, pad: 16, gap: 8, icon: 24,
  label: { size: 14, lh: 20, w: 500 },
  glyph: { selected: 'StarsFilled', unselected: 'Stars' }
};

export const RAIL_ITEM_H_VARIANTS = [];
{
  const N = {
    'enabled:none:false': 36558, 'enabled:small:false': 36562, 'enabled:large:false': 36567,
    'hovered:none:false': 36572, 'hovered:small:false': 36576, 'hovered:large:false': 36581,
    'focused:none:false': 36586, 'focused:small:false': 36590, 'focused:large:false': 36595,
    'pressed:none:false': 36600, 'pressed:small:false': 36604, 'pressed:large:false': 36609,
    'enabled:none:true': 36614, 'enabled:small:true': 36618, 'enabled:large:true': 36623,
    'hovered:none:true': 36628, 'hovered:small:true': 36632, 'hovered:large:true': 36637,
    'focused:none:true': 36642, 'focused:small:true': 36646, 'focused:large:true': 36651,
    'pressed:none:true': 36656, 'pressed:small:true': 36660, 'pressed:large:true': 36665
  };
  for (const k of Object.keys(N)) {
    const p = k.split(':');
    RAIL_ITEM_H_VARIANTS.push({ node: '58016:' + N[k], state: p[0], badge: p[1], selected: p[2] === 'true' });
  }
}

export function verifyRailItemHorizontal() {
  const nodes = new Set(RAIL_ITEM_H_VARIANTS.map((v) => v.node));
  const ok = nodes.size === 24 &&
    new Set(RAIL_ITEM_H_VARIANTS.map((v) => v.state)).size === 4 &&
    new Set(RAIL_ITEM_H_VARIANTS.map((v) => v.badge)).size === 3 &&
    new Set(RAIL_ITEM_H_VARIANTS.map((v) => String(v.selected))).size === 2 &&
    RAIL_ITEM_H_VARIANTS.every((v) => { const x = Number(v.node.split(':')[1]); return x >= 36558 && x <= 36665; });
  return { ok, count: 24, uniqueNodes: nodes.size, frame: '58016', from: 36558, to: 36665 };
}

export function M3RailItemHorizontal({
  state,
  selected = false,
  badge = 'none',
  badgeCount = 3,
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
  const m = RAIL_ITEM_H_MEASURED;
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
      data-m3-rail-item-h={selected ? 'selected' : 'unselected'}
      data-m3-state={live}
      data-m3-badge={badge}
      data-m3-node={node}
      style={{ appearance: 'none', border: 'none', margin: 0, position: 'relative', boxSizing: 'border-box',
        height: m.height, borderRadius: m.radius, overflow: 'visible', display: 'flex', alignItems: 'center',
        justifyContent: 'center', gap: m.gap, padding: '0 ' + m.pad + 'px',
        backgroundColor: selected ? v.secondaryContainer : 'transparent',
        transition: transitions, transform: pressScale,
        cursor: disabled || pinned ? undefined : 'pointer', outline: 'none', color: contentInk, ...style }}
      {...rest}
    >
      <span data-m3-state-layer={live} style={{
        position: 'absolute', inset: 0, borderRadius: m.radius, pointerEvents: 'none', overflow: 'hidden',
        backgroundColor: stateLayerColor(layerInk, layer), transition: transitions }} />
      <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: m.icon, height: m.icon, flexShrink: 0 }}>
        <M3Icon name={icon || (selected ? m.glyph.selected : m.glyph.unselected)} size={m.icon} />
      </span>
      <span data-m3-rail-h-label="" style={{ fontFamily: ts.fontFamily, fontSize: m.label.size,
        lineHeight: m.label.lh + 'px', fontWeight: m.label.w, whiteSpace: 'nowrap' }}>{labelText}</span>
      {badge === 'small' && <span data-m3-rail-h-badge="small"><M3Badge size="sm" /></span>}
      {badge === 'large' && <span data-m3-rail-h-badge="large"><M3Badge size="lg" count={badgeCount} /></span>}
      {live === 'focused' && <M3FocusRing radius={m.radius} over={selected ? 'secondaryContainer' : 'surface'} />}
    </button>
  );
}

export default M3RailItemHorizontal;
