import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3FocusRing } from '../foundations/M3FocusRing.jsx';
import { M3Badge } from '../communication/M3Badge.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3RailItem — `Building Blocks/Navigation rail/Vertical nav item`.
   TARGET VERIFIED AGAINST THE .fig FIRST: **48** symbols, 58016:36307…36550 — State(Enabled/Hovered/
   Focused/Pressed) × Badge(None/Small/Large) × Selected(T/F) × Show label(T/F), enumeration verified
   complete by scoped grep (LEDGER 2026-08-15). Ownership PROVEN by reading the instancing container:
   the Rail (AlignmentTopNavItems3) composes exactly this block.

   ANATOMY (36460 enabled/selected/label · 36441 hovered):
     cell 104 × 64 (Show label=True; column, gap 4, pad 6/0) — label off drops the text line
     indicator pill 56 × 32, radius 16 — Selected fills `secondary-container`; unselected transparent
     icon 24 in the pill — `stars_filled` on `on-secondary-container` when selected, `stars` outline on
     `on-surface-variant` otherwise (TWO glyphs — state carried by shape, #101)
     state layer ON THE PILL: rgba(74,68,89,.08) hovered = `on-secondary-container` at hover; the
     unselected layers take `on-surface`; pressed/focus at their tokens
     label 12/16 w500 tracking 0.1, centered — the file paints rgb(98,91,113) = this palette's
     `secondary` when selected; `on-surface-variant` unselected
     badges: Small = dot on the pill's top-end corner; Large = count badge (M3Badge), same corner

   CLICK PHYSICS (the standing owner instruction): the pill's fill and layer animate on `short2`
   standard easing; a live press adds the `short1` scale on the pill only; reduced motion drops
   transitions, never states. Pinned specimens never animate (the M3MenuItem lesson).

   SEMANTICS: a real <button> (rails are toolbars of destinations) with `aria-current="page"` when
   selected — not aria-selected, which needs a listbox/tab context the rail does not have.
   STATUS: WRITTEN 2026-08-15, board pending — do not count as proven until the rail board lands.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const RAIL_ITEM_MEASURED = {
  cellW: 104, cellH: 64, cellHNoLabel: 56, gap: 4, padBlock: 6,
  pill: { w: 56, h: 32, r: 16 }, icon: 24,
  label: { size: 12, lh: 16, w: 500, tracking: '0.1px' },
  glyph: { selected: 'StarsFilled', unselected: 'Stars' }
};

export const RAIL_ITEM_VARIANTS = [];
{
  /* Node table transcribed from the scoped enumeration (LEDGER 2026-08-15). Keyed
     state:badge:selected:showLabel — 48 entries, no computed ids. */
  const N = {
    'pressed:large:true:true': 36307, 'focused:large:true:true': 36313, 'hovered:large:true:true': 36319,
    'enabled:large:true:true': 36325, 'pressed:small:true:true': 36331, 'focused:small:true:true': 36337,
    'hovered:small:true:true': 36343, 'enabled:small:true:true': 36349, 'pressed:large:false:true': 36355,
    'focused:large:false:true': 36361, 'hovered:large:false:true': 36367, 'enabled:large:false:true': 36373,
    'pressed:small:false:true': 36379, 'focused:small:false:true': 36385, 'hovered:small:false:true': 36391,
    'enabled:small:false:true': 36397, 'pressed:none:true:true': 36403, 'pressed:none:true:false': 36408,
    'pressed:small:true:false': 36412, 'pressed:large:true:false': 36417, 'focused:none:true:true': 36422,
    'focused:none:true:false': 36427, 'focused:small:true:false': 36431, 'focused:large:true:false': 36436,
    'hovered:none:true:true': 36441, 'hovered:none:true:false': 36446, 'hovered:small:true:false': 36450,
    'hovered:large:true:false': 36455, 'enabled:none:true:true': 36460, 'enabled:none:true:false': 36465,
    'enabled:small:true:false': 36469, 'enabled:large:true:false': 36474, 'pressed:none:false:true': 36479,
    'focused:none:false:true': 36484, 'focused:none:false:false': 36489, 'focused:small:false:false': 36493,
    'focused:large:false:false': 36498, 'pressed:none:false:false': 36503, 'pressed:small:false:false': 36507,
    'pressed:large:false:false': 36512, 'hovered:none:false:true': 36517, 'hovered:none:false:false': 36522,
    'hovered:small:false:false': 36526, 'hovered:large:false:false': 36531, 'enabled:none:false:true': 36536,
    'enabled:none:false:false': 36541, 'enabled:small:false:false': 36545, 'enabled:large:false:false': 36550
  };
  for (const key of Object.keys(N)) {
    const p = key.split(':');
    RAIL_ITEM_VARIANTS.push({ node: '58016:' + N[key], state: p[0], badge: p[1], selected: p[2] === 'true', showLabel: p[3] === 'true' });
  }
}

export function verifyRailItem() {
  const nodes = new Set(RAIL_ITEM_VARIANTS.map((v) => v.node));
  const axes = {
    state: new Set(RAIL_ITEM_VARIANTS.map((v) => v.state)),
    badge: new Set(RAIL_ITEM_VARIANTS.map((v) => v.badge)),
    selected: new Set(RAIL_ITEM_VARIANTS.map((v) => String(v.selected))),
    showLabel: new Set(RAIL_ITEM_VARIANTS.map((v) => String(v.showLabel)))
  };
  const inRange = RAIL_ITEM_VARIANTS.every((v) => { const x = Number(v.node.split(':')[1]); return x >= 36307 && x <= 36550; });
  return { ok: nodes.size === 48 && axes.state.size === 4 && axes.badge.size === 3 &&
    axes.selected.size === 2 && axes.showLabel.size === 2 && inRange,
    count: RAIL_ITEM_VARIANTS.length, uniqueNodes: nodes.size, frame: '58016', from: 36307, to: 36550 };
}

export function M3RailItem({
  state,
  selected = false,
  badge = 'none',
  badgeCount = 3,
  showLabel = true,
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
  const m = RAIL_ITEM_MEASURED;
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
  const layer = live === 'enabled' ? 0 : stateOpacity(live, st);
  const transitions = reduced ? undefined
    : 'background-color ' + motion.duration.short2 + 'ms ' + motion.easing.standard +
      ', transform ' + motion.duration.short1 + 'ms ' + motion.easing.standard;
  const pressScale = !reduced && !pinned && live === 'pressed' ? 'scale(0.96)' : undefined;

  return (
    <button
      type="button"
      /* Show label hides the VISUAL label line only — the accessible name stays (C10 caught the
         nameless-button variant on the first board run). */
      aria-label={showLabel ? undefined : labelText}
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
      data-m3-rail-item={selected ? 'selected' : 'unselected'}
      data-m3-state={live}
      data-m3-badge={badge}
      data-m3-show-label={String(!!showLabel)}
      data-m3-node={node}
      style={{ appearance: 'none', border: 'none', background: 'none', margin: 0, position: 'relative',
        boxSizing: 'border-box', width: m.cellW, height: showLabel ? m.cellH : m.cellHNoLabel,
        padding: m.padBlock + 'px 0', display: 'flex', flexDirection: 'column', gap: m.gap,
        justifyContent: 'center', alignItems: 'center', cursor: disabled || pinned ? undefined : 'pointer',
        outline: 'none', color: 'inherit', ...style }}
      {...rest}
    >
      <span data-m3-rail-pill="" style={{
        position: 'relative', width: m.pill.w, height: m.pill.h, borderRadius: m.pill.r,
        display: 'grid', placeItems: 'center', flexShrink: 0, overflow: 'visible',
        backgroundColor: selected ? v.secondaryContainer : 'transparent',
        transition: transitions, transform: pressScale
      }}>
        <span data-m3-state-layer={live} style={{
          position: 'absolute', inset: 0, borderRadius: m.pill.r, pointerEvents: 'none',
          overflow: 'hidden', backgroundColor: stateLayerColor(layerInk, layer), transition: transitions
        }} />
        <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: m.icon, height: m.icon,
          color: selected ? v.onSecondaryContainer : v.onSurfaceVariant }}>
          <M3Icon name={icon || (selected ? m.glyph.selected : m.glyph.unselected)} size={m.icon} />
        </span>
        {badge === 'small' && (
          <span data-m3-rail-badge="small" style={{ position: 'absolute', top: 2, insetInlineEnd: 12 }}>
            <M3Badge size="sm" />
          </span>
        )}
        {badge === 'large' && (
          <span data-m3-rail-badge="large" style={{ position: 'absolute', top: -4, insetInlineEnd: 4 }}>
            <M3Badge size="lg" count={badgeCount} />
          </span>
        )}
        {live === 'focused' && <M3FocusRing radius={m.pill.r} over={selected ? 'secondaryContainer' : 'surface'} />}
      </span>
      {showLabel && (
        <span data-m3-rail-label="" style={{ fontFamily: ts.fontFamily, fontSize: m.label.size,
          lineHeight: m.label.lh + 'px', fontWeight: m.label.w, letterSpacing: m.label.tracking,
          textAlign: 'center', color: selected ? v.secondary : v.onSurfaceVariant }}>{labelText}</span>
      )}
    </button>
  );
}

export default M3RailItem;
