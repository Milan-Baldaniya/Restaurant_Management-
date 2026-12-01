import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3FocusRing } from '../foundations/M3FocusRing.jsx';
import { M3Badge } from '../communication/M3Badge.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3NavBarItem — `Building Blocks/Navigation bars/{Vertical,Horizontal} nav item`, the classic
   MOBILE navigation bar's destinations (NOT the XR 57547 set, which is excluded).
   TARGETS VERIFIED AGAINST THE .fig FIRST — the two bands are DIFFERENT sizes, enumerated by grep
   2026-08-16, NOT a cross-product:
   · VERTICAL (band 3, 104×64): **5** symbols only — Selected=T×Enabled + Selected=F×(Enabled/
     Hovered/Focused/Pressed), Badge=None is the axis's only value. 58016:37073/37078/37083/
     37088/37093.
   · HORIZONTAL (band 4, 92×64): the full **24** — State ×4 × Badge(None/Small/Large) ×
     Selected ×2. 58016:37100…37230.
   OWNERSHIP (grep receipts, LEDGER 2026-08-16): vertical rows NavItems 3/4/5 (37260/37264/37269,
   412×64) instance band 3 and are used by the Examples mobile screens; horizontal rows
   NavItems 3…6 (37237/37241/37246/37252, 741×64) instance band 4.

   ANATOMY, from the file:
   · Vertical: column pad 6/0 gap 4, icon container 56×32 r16, icon 24, label 12/16 w500 BELOW,
     centered. Selected pill `secondary-container`, icon ink `on-secondary-container`
     (rgb(74,68,89) ✓); label ink SELECTED = `secondary` (rgb(98,91,113), the file's own value —
     DISCREPANCY #285: M3 web spec says on-surface; the kit's render wins, P1/P2), UNSELECTED =
     `on-surface-variant` (rgb(73,69,79) ✓).
   · Horizontal: column gap 4, pill 40 high r20 stretched, state layer pad 8/16 gap 4 holds
     icon 24 + label 12/16 w500 INSIDE. Selected fills the pill, both inks
     `on-secondary-container`; unselected `on-surface-variant`.
   · Badges (horizontal only): Small = 6 dot at icon-offset +18/-0 (file: left 34 top 8 with icon
     at 16/8); Large = 16 count at +12/-2 (left 28 top 6). Composes the proven M3Badge.
   · State layers ON THE PILL, ink = content ink: the kit itself draws hover .08 and pressed .10
     here (rgba(74,68,89,.08)/.1 ✓ token scale); focus .10 per ruling #143.
   Glyphs: the stars pair — state carried by SHAPE (#101).

   CLICK PHYSICS: the standing contract — layers on short2/standard, live-press short1 scale on
   the pill, pinned specimens never animate, reduced motion drops transitions only.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const NAVBAR_ITEM_MEASURED = {
  vertical: { width: 104, height: 64, pad: '6px 0', gap: 4, pill: { w: 56, h: 32, r: 16 }, icon: 24,
    label: { size: 12, lh: 16, w: 500 } },
  horizontal: { width: 92, height: 64, gap: 4, pill: { h: 40, r: 20, padInline: 16, gap: 4 }, icon: 24,
    label: { size: 12, lh: 16, w: 500 } },
  badge: { small: { size: 6, dx: 18, dy: 0 }, large: { size: 16, dx: 12, dy: -2 } },
  glyph: { selected: 'StarsFilled', unselected: 'Stars' }
};

export const NAVBAR_ITEM_VARIANTS = [];
{
  const V = { 'enabled:true': 37073, 'pressed:false': 37078, 'focused:false': 37083, 'hovered:false': 37088, 'enabled:false': 37093 };
  for (const k of Object.keys(V)) { const p = k.split(':');
    NAVBAR_ITEM_VARIANTS.push({ node: '58016:' + V[k], orientation: 'vertical', state: p[0], badge: 'none', selected: p[1] === 'true' }); }
  const H = {
    'enabled:none:true': 37100, 'enabled:small:true': 37105, 'enabled:large:true': 37111,
    'enabled:none:false': 37117, 'enabled:small:false': 37122, 'enabled:large:false': 37128,
    'hovered:none:true': 37134, 'hovered:small:true': 37139, 'hovered:large:true': 37145,
    'hovered:none:false': 37151, 'hovered:small:false': 37156, 'hovered:large:false': 37162,
    'focused:none:true': 37168, 'focused:small:true': 37173, 'focused:large:true': 37179,
    'focused:none:false': 37185, 'focused:small:false': 37190, 'focused:large:false': 37196,
    'pressed:none:true': 37202, 'pressed:small:true': 37207, 'pressed:large:true': 37213,
    'pressed:none:false': 37219, 'pressed:small:false': 37224, 'pressed:large:false': 37230
  };
  for (const k of Object.keys(H)) { const p = k.split(':');
    NAVBAR_ITEM_VARIANTS.push({ node: '58016:' + H[k], orientation: 'horizontal', state: p[0], badge: p[1], selected: p[2] === 'true' }); }
}

export function verifyNavBarItem() {
  const nodes = new Set(NAVBAR_ITEM_VARIANTS.map((v) => v.node));
  const vert = NAVBAR_ITEM_VARIANTS.filter((v) => v.orientation === 'vertical');
  const horiz = NAVBAR_ITEM_VARIANTS.filter((v) => v.orientation === 'horizontal');
  const ok = NAVBAR_ITEM_VARIANTS.length === 29 && nodes.size === 29 &&
    vert.length === 5 && vert.every((v) => v.badge === 'none') &&
    vert.filter((v) => v.selected).length === 1 &&
    horiz.length === 24 &&
    new Set(horiz.map((v) => v.state + ':' + v.badge + ':' + v.selected)).size === 24 &&
    new Set(horiz.map((v) => v.state)).size === 4 && new Set(horiz.map((v) => v.badge)).size === 3;
  return { ok, count: 29, uniqueNodes: nodes.size, vertical: vert.length, horizontal: horiz.length,
    bands: ['58016:37073…37093', '58016:37100…37230'] };
}

export function M3NavBarItem({
  orientation = 'vertical',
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
  const m = NAVBAR_ITEM_MEASURED[orientation], mb = NAVBAR_ITEM_MEASURED.badge;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const prefersReduced = React.useMemo(() => typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false, []);
  const reduced = reducedMotion == null ? prefersReduced : !!reducedMotion;

  const pinned = state != null;
  const live = pinned ? state
    : disabled ? 'enabled' : pressed ? 'pressed' : focused ? 'focused' : hovered ? 'hovered' : 'enabled';
  const pillInk = selected ? v.onSecondaryContainer : v.onSurfaceVariant;
  const labelInk = orientation === 'vertical'
    ? (selected ? v.secondary /* #285 — the file's own value */ : v.onSurfaceVariant)
    : pillInk;
  const layer = live === 'enabled' ? 0 : stateOpacity(live, st);
  const transitions = reduced ? undefined
    : 'background-color ' + motion.duration.short2 + 'ms ' + motion.easing.standard +
      ', transform ' + motion.duration.short1 + 'ms ' + motion.easing.standard;
  const pressScale = !reduced && !pinned && live === 'pressed' ? 'scale(0.96)' : undefined;
  const glyph = icon || (selected ? m.glyph ? m.glyph.selected : NAVBAR_ITEM_MEASURED.glyph.selected : NAVBAR_ITEM_MEASURED.glyph.unselected);

  const iconEl = (
    <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: m.icon, height: m.icon, flexShrink: 0, position: 'relative' }}>
      <M3Icon name={icon || (selected ? NAVBAR_ITEM_MEASURED.glyph.selected : NAVBAR_ITEM_MEASURED.glyph.unselected)} size={m.icon} />
      {badge === 'small' && <span data-m3-navbar-badge="small" style={{ position: 'absolute', left: mb.small.dx, top: mb.small.dy }}><M3Badge size="sm" /></span>}
      {badge === 'large' && <span data-m3-navbar-badge="large" style={{ position: 'absolute', left: mb.large.dx, top: mb.large.dy }}><M3Badge size="lg" count={badgeCount} /></span>}
    </span>
  );
  const labelEl = (
    <span data-m3-navbar-label="" style={{ fontFamily: ts.fontFamily, fontSize: m.label.size,
      lineHeight: m.label.lh + 'px', fontWeight: m.label.w, letterSpacing: '0.1px', whiteSpace: 'nowrap',
      color: labelInk, transition: transitions }}>{labelText}</span>
  );
  const pillStyle = orientation === 'vertical'
    ? { width: m.pill.w, height: m.pill.h, borderRadius: m.pill.r, flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center' }
    : { height: m.pill.h, borderRadius: m.pill.r, alignSelf: 'stretch',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: m.pill.gap,
        paddingInline: m.pill.padInline, boxSizing: 'border-box' };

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
      data-m3-navbar-item={selected ? 'selected' : 'unselected'}
      data-m3-orientation={orientation}
      data-m3-state={live}
      data-m3-badge={badge}
      data-m3-node={node}
      style={{ appearance: 'none', border: 'none', margin: 0, background: 'transparent', position: 'relative',
        boxSizing: 'border-box', height: m.height, minWidth: m.width, display: 'flex', flexDirection: 'column',
        gap: m.gap, padding: orientation === 'vertical' ? m.pad : 0, alignItems: 'center', justifyContent: 'center',
        cursor: disabled || pinned ? undefined : 'pointer', outline: 'none', color: pillInk, ...style }}
      {...rest}
    >
      <span data-m3-navbar-pill="" style={{ position: 'relative', overflow: 'visible',
        backgroundColor: selected ? v.secondaryContainer : 'transparent',
        transition: transitions, transform: pressScale, ...pillStyle }}>
        <span data-m3-state-layer={live} style={{ position: 'absolute', inset: 0, borderRadius: m.pill.r,
          pointerEvents: 'none', overflow: 'hidden', backgroundColor: stateLayerColor(pillInk, layer),
          transition: transitions }} />
        {iconEl}
        {orientation === 'horizontal' && labelEl}
        {live === 'focused' && <M3FocusRing radius={m.pill.r} over={selected ? 'secondaryContainer' : 'surface'} />}
      </span>
      {orientation === 'vertical' && labelEl}
    </button>
  );
}

export default M3NavBarItem;
