import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Slider — the kit's STANDARD slider (Expressive), first of the family's three sets
   (Centered and Range follow as their own runs — LEDGER).
   TARGET VERIFIED AGAINST THE .fig FIRST: **120** symbols, 58008:10357…10974 —
   Orientation(Horizontal/Vertical) × Size(XSmall/Small/Medium/Large/XLarge) ×
   State(Enabled/Hovered/Pressed/Disabled) × Value(0/50/100), enumerated per-size in file order
   (E50,E100,E0,H50,H100,H0,P50,P100,P0,D50,D100,D0).

   ANATOMY (all values file-read): main axis 354; TRACK thickness per size 16/24/40/56/96
   (ActiveTrack receipts); container cross = max(44, track+12) — the specimens measure 44/44/52/
   68/108. Active track fill `primary` (rgb(103,80,164) ✓), outer corners r16, inner r2
   ("16px 2px 2px 16px"); inactive track mirrored, fill `secondary-container`; gap 6 around the
   HANDLE — 4 wide × 44 r2 `primary`; **pressed narrows the handle to 2** (the file's ActiveTrack
   169→170 receipt). Hovered draws no extra layer (the kit's hovered symbols equal enabled).
   Disabled: handle + active track `on-surface` (rgb(29,27,32) ✓) at .38; inactive track
   on-surface at .12 (token rule, same call as #143). Stops: 4 dp dots inset 4, ships hidden;
   dot ink `secondary-container` on the active side, `on-secondary-container` on the inactive.
   Value=0 collapses the active segment (handle at the start); Value=100 the inactive.

   **#289 (P1 catch, 2026-08-16)** — the kit's RENDER of 58008:10357 carries an always-visible 4 dp
   STOP INDICATOR dot at the OUTER end of the INACTIVE track (`on-secondary-container` ink; the
   active side has none). The file's `Stops` block ships hidden, so the earlier build had no dot at
   all — the render is authoritative (P1). The 8 dp far-end padding on the inactive-track instances
   is that dot's reserved inset.

   DRAG PHYSICS (live): pointer drag on the whole control maps position→value 1:1 (vertical
   inverts), keyboard arrows step by `step`; pinned specimens never move; reduced motion drops
   the settle transition only.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const SLIDER_MEASURED = {
  length: 354, gap: 6,
  track: { xsmall: 16, small: 24, medium: 40, large: 56, xlarge: 96 },
  cross: (t) => Math.max(44, t + 12),
  handle: { w: 4, wPressed: 2, h: 44, r: 2 },
  radius: { outer: 16, inner: 2 },
  stops: { dot: 4, inset: 4 }
};

export const SLIDER_SIZES = ['xsmall', 'small', 'medium', 'large', 'xlarge'];
export const SLIDER_STATES = ['enabled', 'hovered', 'pressed', 'disabled'];

export const SLIDER_VARIANTS = [];
{
  const BLOCKS = {
    'horizontal:xsmall': [10357, 10362, 10366, 10370, 10375, 10379, 10383, 10389, 10394, 10399, 10404, 10408],
    'horizontal:small': [10412, 10417, 10421, 10425, 10430, 10434, 10438, 10444, 10449, 10454, 10459, 10463],
    'horizontal:medium': [10467, 10473, 10478, 10483, 10489, 10494, 10499, 10506, 10512, 10518, 10524, 10529],
    'horizontal:large': [10534, 10540, 10545, 10550, 10556, 10561, 10566, 10573, 10579, 10585, 10591, 10596],
    'horizontal:xlarge': [10601, 10607, 10612, 10617, 10623, 10628, 10633, 10640, 10646, 10652, 10658, 10663],
    'vertical:xsmall': [10668, 10673, 10677, 10681, 10686, 10690, 10694, 10700, 10705, 10710, 10715, 10719],
    'vertical:small': [10723, 10728, 10732, 10736, 10741, 10745, 10749, 10755, 10760, 10765, 10770, 10774],
    'vertical:medium': [10778, 10784, 10789, 10794, 10800, 10805, 10810, 10817, 10823, 10829, 10835, 10840],
    'vertical:large': [10845, 10851, 10856, 10861, 10867, 10872, 10877, 10884, 10890, 10896, 10902, 10907],
    'vertical:xlarge': [10912, 10918, 10923, 10928, 10934, 10939, 10944, 10951, 10957, 10963, 10969, 10974]
  };
  const ORDER = [['enabled', 50], ['enabled', 100], ['enabled', 0], ['hovered', 50], ['hovered', 100], ['hovered', 0],
    ['pressed', 50], ['pressed', 100], ['pressed', 0], ['disabled', 50], ['disabled', 100], ['disabled', 0]];
  for (const key of Object.keys(BLOCKS)) {
    const p = key.split(':');
    BLOCKS[key].forEach((n, i) => SLIDER_VARIANTS.push({
      node: '58008:' + n, orientation: p[0], size: p[1], state: ORDER[i][0], value: ORDER[i][1] }));
  }
}

export function verifySlider() {
  const nodes = new Set(SLIDER_VARIANTS.map((v) => v.node));
  const combos = new Set(SLIDER_VARIANTS.map((v) => v.orientation + ':' + v.size + ':' + v.state + ':' + v.value));
  const ok = SLIDER_VARIANTS.length === 120 && nodes.size === 120 && combos.size === 120 &&
    new Set(SLIDER_VARIANTS.map((v) => v.orientation)).size === 2 &&
    new Set(SLIDER_VARIANTS.map((v) => v.size)).size === 5 &&
    new Set(SLIDER_VARIANTS.map((v) => v.state)).size === 4 &&
    new Set(SLIDER_VARIANTS.map((v) => v.value)).size === 3 &&
    SLIDER_VARIANTS.every((v) => { const x = Number(v.node.split(':')[1]); return x >= 10357 && x <= 10974; });
  return { ok, count: 120, uniqueNodes: nodes.size, frame: '58008:10357…10974' };
}

export function M3Slider({
  orientation = 'horizontal',
  size = 'medium',
  state,
  value: valueProp = 50,
  min = 0,
  max = 100,
  step = 1,
  showStops = false,
  stopCount = 11,
  disabled = false,
  reducedMotion,
  onChange,
  node,
  ariaLabel = 'Slider',
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const motion = theme.transitions;
  const m = SLIDER_MEASURED;
  const prefersReduced = React.useMemo(() => typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false, []);
  const reduced = reducedMotion == null ? prefersReduced : !!reducedMotion;
  const pinned = state != null;
  const isDisabled = disabled || state === 'disabled';
  const [liveValue, setLiveValue] = React.useState(valueProp);
  const [dragging, setDragging] = React.useState(false);
  const rootRef = React.useRef(null);
  React.useEffect(() => { if (!dragging) setLiveValue(valueProp); }, [valueProp]);

  const value = pinned ? valueProp : liveValue;
  const frac = (value - min) / (max - min);
  const live = pinned ? state : dragging ? 'pressed' : 'enabled';
  const horizontal = orientation === 'horizontal';
  const track = m.track[size];
  const cross = m.cross(track);
  const handleW = live === 'pressed' ? m.handle.wPressed : m.handle.w;

  const posToValue = (e) => {
    const r = rootRef.current.getBoundingClientRect();
    const f = horizontal ? (e.clientX - r.left) / r.width : 1 - (e.clientY - r.top) / r.height;
    const raw = min + Math.min(1, Math.max(0, f)) * (max - min);
    return Math.round(raw / step) * step;
  };
  const startDrag = (e) => { if (pinned || isDisabled) return;
    if (e.currentTarget.setPointerCapture) { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ } }
    setDragging(true); const nv = posToValue(e); setLiveValue(nv); if (onChange) onChange(nv); };
  const moveDrag = (e) => { if (pinned || isDisabled || !dragging) return;
    const nv = posToValue(e); setLiveValue(nv); if (onChange) onChange(nv); };
  const endDrag = () => { if (!pinned) setDragging(false); };
  const onKey = (e) => { if (pinned || isDisabled) return;
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? step : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -step : 0;
    if (d) { e.preventDefault(); const nv = Math.min(max, Math.max(min, value + d)); setLiveValue(nv); if (onChange) onChange(nv); } };

  const ink = isDisabled ? v.onSurface : v.primary;
  const activeAlpha = isDisabled ? 0.38 : 1;
  const inactiveBg = isDisabled ? v.onSurface : v.secondaryContainer;
  const inactiveAlpha = isDisabled ? 0.12 : 1;
  const rO = m.radius.outer, rI = m.radius.inner;
  const mainLen = 'calc(' + (frac * 100) + '% - ' + (m.gap + handleW / 2) + 'px)';
  const restLen = 'calc(' + ((1 - frac) * 100) + '% - ' + (m.gap + handleW / 2) + 'px)';
  const transition = reduced || dragging ? undefined
    : spatialTransition(theme, 'width', 'fast') + ', ' + spatialTransition(theme, 'height', 'fast');

  const seg = (kind) => {
    const isActive = kind === 'active';
    const len = isActive ? mainLen : restLen;
    const radius = horizontal
      ? (isActive ? rO + 'px ' + rI + 'px ' + rI + 'px ' + rO + 'px' : rI + 'px ' + rO + 'px ' + rO + 'px ' + rI + 'px')
      : (isActive ? rI + 'px ' + rI + 'px ' + rO + 'px ' + rO + 'px' : rO + 'px ' + rO + 'px ' + rI + 'px ' + rI + 'px');
    return (
      <div data-m3-slider-track={kind} style={{
        [horizontal ? 'width' : 'height']: len,
        [horizontal ? 'height' : 'width']: track,
        minWidth: 0, minHeight: 0, borderRadius: radius, overflow: 'hidden', position: 'relative',
        backgroundColor: isActive ? ink : inactiveBg, opacity: isActive ? activeAlpha : inactiveAlpha,
        transition, flexShrink: 1, flexGrow: 0 }}>
        {!isActive && (1 - frac) > 0.02 && <span data-m3-stop-end="" style={{ position: 'absolute',
          ...(horizontal ? { right: m.stops.inset, top: '50%', transform: 'translateY(-50%)' }
            : { top: m.stops.inset, left: '50%', transform: 'translateX(-50%)' }),
          width: m.stops.dot, height: m.stops.dot, borderRadius: m.stops.dot,
          backgroundColor: isDisabled ? v.onSurface : v.onSecondaryContainer }} />}
        {showStops && <div data-m3-slider-stops="" style={{ position: 'absolute', inset: 0,
          display: 'flex', flexDirection: horizontal ? 'row' : 'column', justifyContent: 'space-between',
          alignItems: 'center', padding: m.stops.inset }}>
          {Array.from({ length: Math.max(2, Math.round(stopCount * (isActive ? frac : 1 - frac))) }, (_, i) => (
            <span key={i} style={{ width: m.stops.dot, height: m.stops.dot, borderRadius: m.stops.dot,
              backgroundColor: isActive ? v.secondaryContainer : v.onSecondaryContainer, flexShrink: 0 }} />
          ))}
        </div>}
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      role="slider"
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-orientation={orientation}
      aria-disabled={isDisabled ? 'true' : undefined}
      tabIndex={pinned || isDisabled ? undefined : 0}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKey}
      data-m3-slider={orientation}
      data-m3-size={size}
      data-m3-state={live}
      data-m3-value={value}
      data-m3-node={node}
      style={{ boxSizing: 'border-box', position: 'relative',
        [horizontal ? 'width' : 'height']: m.length,
        [horizontal ? 'height' : 'width']: cross,
        display: 'flex', flexDirection: horizontal ? 'row' : 'column-reverse',
        gap: m.gap, alignItems: 'center', justifyContent: 'center',
        cursor: pinned || isDisabled ? undefined : 'pointer', outline: 'none',
        touchAction: 'none', ...style }}
      {...rest}
    >
      {seg('active')}
      <span data-m3-slider-handle="" style={{
        [horizontal ? 'width' : 'height']: handleW,
        [horizontal ? 'height' : 'width']: m.handle.h,
        borderRadius: m.handle.r, backgroundColor: ink, opacity: activeAlpha, flexShrink: 0,
        transition }} />
      {seg('inactive')}
    </div>
  );
}

export default M3Slider;
