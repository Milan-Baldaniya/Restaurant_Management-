import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3CenteredSlider — the kit's CENTERED slider (Expressive), set 2 of the family's three.
   TARGET VERIFIED AGAINST THE .fig FIRST: **120** symbols, 58008:10980…11803 —
   Orientation ×2 × Size ×5 × State ×4 × Value(0 / −50 / +50), enumerated per size block in file
   order (E0,E−50,E+50,H0,H−50,H+50,P0,P−50,P+50,D0,D−50,D+50); **Medium HORIZONTAL is the one block
   the file orders Hovered-first**, transcribed as-is.

   ANATOMY — the standard slider's receipts (main axis 354 · track 16/24/40/56/96 · container cross
   max(44, track+12) · handle 4×44 r2, pressed narrows to 2 · gap 6 either side of the handle ·
   outer corners r16 / inner r2 · `primary` active, `secondary-container` inactive · disabled
   on-surface .38 / .12) PLUS three receipts read for this set:
   1. **The active segment grows from the CENTRE**, not from the start: value 0 puts the handle at
      the mid-point (58008:11020 — inactive 0…177, handle 176…178, inactive 177…354, NO active
      track); −50 puts it at 25% with the active running handle→centre (11027: left 0…88 visible
      …81, handle 87…89, active 95…175, right 179…354); +50 mirrors it (10993: left 0…175, active
      179…258, handle 264…268, right 274…354). Both ends of the active track are therefore INNER —
      **r2 on all four corners**.
   2. **The centre boundary gap is 4** (2 per side): in BOTH reads the segment on the centre's far
      side ends at 175 and the next starts at 179, around x=177.
   3. **PRESSED additionally carries the `Value indicator`** (.Building Blocks/Value indicator,
      58008:12384): min 48 × 44, radius 1000, padding 12/16, `inverse-surface` fill (rgb 50,47,53 ✓)
      with a 14/20 w500 `inverse-on-surface` label (rgb 245,239,247 ✓), centred on the handle and
      clear of it by 4 (11020: indicator top −62 in a band at top 14 → bottom −4, handle top 0).
      The kit renders it OUTSIDE the symbol bounds, so the vertical placement (leading side, same
      4 clearance) is carried from the horizontal receipt — noted, not claimed as a file read.
   4. **#289's end stop indicator** applies here too, and the centred set is where the kit's own
      render proves it twice: 58008:11525's render shows a 4 dp dot at the OUTER end of BOTH
      inactive tracks (`on-secondary-container`).

   DRAG PHYSICS (live): pointer maps position→value across min…max (−100…100, centre 0; vertical
   inverts), keyboard arrows step, dragging shows the value indicator and narrows the handle.
   Pinned specimens never move; reduced motion drops the settle transition only.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const CENTERED_MEASURED = {
  length: 354, gap: 6, centreGap: 2, centre: 177,
  track: { xsmall: 16, small: 24, medium: 40, large: 56, xlarge: 96 },
  cross: (t) => Math.max(44, t + 12),
  handle: { w: 4, wPressed: 2, h: 44, r: 2 },
  radius: { outer: 16, inner: 2 },
  stop: { dot: 4, inset: 4 },
  indicator: { minWidth: 48, height: 44, padX: 16, padY: 12, radius: 1000, clear: 4, size: 14, line: 20, weight: 500 }
};

export const CENTERED_SIZES = ['xsmall', 'small', 'medium', 'large', 'xlarge'];
export const CENTERED_STATES = ['enabled', 'hovered', 'pressed', 'disabled'];
export const CENTERED_VALUES = [0, -50, 50];

export const CENTERED_VARIANTS = [];
{
  const BLOCKS = {
    'horizontal:xsmall': [10980, 10986, 10993, 11000, 11006, 11013, 11020, 11027, 11035, 11043, 11049, 11056],
    'horizontal:small': [11063, 11069, 11076, 11083, 11089, 11096, 11103, 11110, 11118, 11126, 11132, 11139],
    'horizontal:medium': [11146, 11152, 11159, 11166, 11172, 11179, 11186, 11193, 11201, 11209, 11215, 11222],
    'horizontal:large': [11229, 11235, 11242, 11249, 11255, 11262, 11269, 11276, 11284, 11292, 11298, 11305],
    'horizontal:xlarge': [11312, 11318, 11325, 11332, 11338, 11345, 11352, 11359, 11367, 11375, 11381, 11388],
    'vertical:xsmall': [11395, 11401, 11408, 11415, 11421, 11428, 11435, 11442, 11450, 11458, 11464, 11471],
    'vertical:small': [11478, 11484, 11491, 11498, 11504, 11511, 11518, 11525, 11533, 11541, 11547, 11554],
    'vertical:medium': [11561, 11567, 11574, 11581, 11587, 11594, 11601, 11608, 11616, 11624, 11630, 11637],
    'vertical:large': [11644, 11650, 11657, 11664, 11670, 11677, 11684, 11691, 11699, 11707, 11713, 11720],
    'vertical:xlarge': [11727, 11733, 11740, 11747, 11753, 11760, 11767, 11774, 11782, 11790, 11796, 11803]
  };
  /* File order per block. Medium HORIZONTAL alone is ordered Hovered-first — transcribed, not normalised. */
  const ORDER = [['enabled', 0], ['enabled', -50], ['enabled', 50], ['hovered', 0], ['hovered', -50], ['hovered', 50],
    ['pressed', 0], ['pressed', -50], ['pressed', 50], ['disabled', 0], ['disabled', -50], ['disabled', 50]];
  const ORDER_MEDIUM_H = [['hovered', 0], ['hovered', -50], ['hovered', 50], ['enabled', 0], ['enabled', -50], ['enabled', 50],
    ['pressed', 0], ['pressed', -50], ['pressed', 50], ['disabled', 0], ['disabled', -50], ['disabled', 50]];
  for (const key of Object.keys(BLOCKS)) {
    const p = key.split(':');
    const order = key === 'horizontal:medium' ? ORDER_MEDIUM_H : ORDER;
    BLOCKS[key].forEach((n, i) => CENTERED_VARIANTS.push({
      node: '58008:' + n, orientation: p[0], size: p[1], state: order[i][0], value: order[i][1] }));
  }
}

export function verifyCenteredSlider() {
  const nodes = new Set(CENTERED_VARIANTS.map((v) => v.node));
  const combos = new Set(CENTERED_VARIANTS.map((v) => v.orientation + ':' + v.size + ':' + v.state + ':' + v.value));
  const ok = CENTERED_VARIANTS.length === 120 && nodes.size === 120 && combos.size === 120 &&
    new Set(CENTERED_VARIANTS.map((v) => v.orientation)).size === 2 &&
    new Set(CENTERED_VARIANTS.map((v) => v.size)).size === 5 &&
    new Set(CENTERED_VARIANTS.map((v) => v.state)).size === 4 &&
    new Set(CENTERED_VARIANTS.map((v) => v.value)).size === 3 &&
    CENTERED_VARIANTS.every((v) => { const x = Number(v.node.split(':')[1]); return x >= 10980 && x <= 11803; });
  return { ok, count: 120, uniqueNodes: nodes.size, frame: '58008:10980…11803' };
}

export function M3CenteredSlider({
  orientation = 'horizontal',
  size = 'medium',
  state,
  value: valueProp = 0,
  min = -100,
  max = 100,
  step = 1,
  showIndicator,
  disabled = false,
  reducedMotion,
  onChange,
  formatValue,
  node,
  ariaLabel = 'Centered slider',
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const motion = theme.transitions;
  const m = CENTERED_MEASURED;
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
  const live = pinned ? state : dragging ? 'pressed' : 'enabled';
  const horizontal = orientation === 'horizontal';
  const track = m.track[size];
  const cross = m.cross(track);
  const hw = live === 'pressed' ? m.handle.wPressed : m.handle.w;
  const frac = Math.min(1, Math.max(0, (value - min) / (max - min)));
  const p = frac * m.length;              /* handle centre along the main axis */
  const c = m.centre;
  const cg = m.centreGap;
  const g = m.gap;
  const trackOff = (cross - track) / 2;   /* cross-axis offset of a track band */
  const handleOff = (cross - m.handle.h) / 2;
  const showValue = showIndicator == null ? live === 'pressed' : !!showIndicator;

  /* Segment geometry — the file's own absolute model (P1). Lengths reproduce 11020 / 11027 / 10993
     to ≤1 px: value 0 → 170 | handle | 170; −50 → 81 | handle | 79 | 175; +50 → 175 | 79 | handle | 80. */
  const below = value < 0, above = value > 0;
  const segs = [];
  if (below) {
    segs.push({ kind: 'inactive', end: 'outer-start', start: 0, len: p - hw / 2 - g });
    segs.push({ kind: 'active', end: 'inner', start: p + hw / 2 + g, len: (c - cg) - (p + hw / 2 + g) });
    segs.push({ kind: 'inactive', end: 'outer-end', start: c + cg, len: m.length - (c + cg) });
  } else if (above) {
    segs.push({ kind: 'inactive', end: 'outer-start', start: 0, len: c - cg });
    segs.push({ kind: 'active', end: 'inner', start: c + cg, len: (p - hw / 2 - g) - (c + cg) });
    segs.push({ kind: 'inactive', end: 'outer-end', start: p + hw / 2 + g, len: m.length - (p + hw / 2 + g) });
  } else {
    segs.push({ kind: 'inactive', end: 'outer-start', start: 0, len: c - hw / 2 - g });
    segs.push({ kind: 'inactive', end: 'outer-end', start: c + hw / 2 + g, len: m.length - (c + hw / 2 + g) });
  }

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
  const transition = reduced || dragging ? undefined
    : spatialTransition(theme, 'all', 'fast');

  const radiusFor = (seg) => {
    if (seg.kind === 'active') return rI + 'px';
    /* outer corner on the extreme end, inner corner facing the handle / centre */
    const outerAtStart = seg.end === 'outer-start';
    if (horizontal) return outerAtStart ? rO + 'px ' + rI + 'px ' + rI + 'px ' + rO + 'px'
      : rI + 'px ' + rO + 'px ' + rO + 'px ' + rI + 'px';
    /* vertical: main axis runs bottom→top, so outer-start is the BOTTOM cap */
    return outerAtStart ? rI + 'px ' + rI + 'px ' + rO + 'px ' + rO + 'px'
      : rO + 'px ' + rO + 'px ' + rI + 'px ' + rI + 'px';
  };

  const segEl = (seg, i) => {
    const len = Math.max(0, seg.len);
    if (len <= 0) return null;
    const isActive = seg.kind === 'active';
    const box = horizontal
      ? { left: seg.start, top: trackOff, width: len, height: track }
      : { bottom: seg.start, left: trackOff, height: len, width: track };
    const dotAt = seg.end === 'outer-start'
      ? (horizontal ? { left: m.stop.inset, top: '50%', transform: 'translateY(-50%)' }
        : { bottom: m.stop.inset, left: '50%', transform: 'translateX(-50%)' })
      : (horizontal ? { right: m.stop.inset, top: '50%', transform: 'translateY(-50%)' }
        : { top: m.stop.inset, left: '50%', transform: 'translateX(-50%)' });
    return (
      <div key={seg.kind + i} data-m3-slider-track={seg.kind} data-m3-seg-end={seg.end} style={{
        position: 'absolute', ...box, boxSizing: 'border-box', overflow: 'hidden',
        borderRadius: radiusFor(seg), transition,
        backgroundColor: isActive ? ink : inactiveBg, opacity: isActive ? activeAlpha : inactiveAlpha }}>
        {!isActive && len >= m.stop.dot + m.stop.inset * 2 && <span data-m3-stop-end="" style={{
          position: 'absolute', ...dotAt, width: m.stop.dot, height: m.stop.dot, borderRadius: m.stop.dot,
          backgroundColor: isDisabled ? v.onSurface : v.onSecondaryContainer }} />}
      </div>
    );
  };

  const label = formatValue ? formatValue(value) : String(value);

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
      data-m3-centered-slider={orientation}
      data-m3-slider={orientation}
      data-m3-size={size}
      data-m3-state={live}
      data-m3-value={value}
      data-m3-node={node}
      style={{ boxSizing: 'border-box', position: 'relative',
        width: horizontal ? m.length : cross,
        height: horizontal ? cross : m.length,
        cursor: pinned || isDisabled ? undefined : 'pointer', outline: 'none',
        touchAction: 'none', ...style }}
      {...rest}
    >
      {segs.map(segEl)}
      <span data-m3-slider-handle="" style={{ position: 'absolute',
        ...(horizontal
          ? { left: p - hw / 2, top: handleOff, width: hw, height: m.handle.h }
          : { bottom: p - hw / 2, left: handleOff, height: hw, width: m.handle.h }),
        borderRadius: m.handle.r, backgroundColor: ink, opacity: activeAlpha, transition }} />
      {showValue && <span data-m3-value-indicator="" style={{ position: 'absolute',
        ...(horizontal
          ? { left: p, top: handleOff - m.indicator.height - m.indicator.clear, transform: 'translateX(-50%)' }
          : { bottom: p, left: handleOff - m.indicator.clear, transform: 'translate(-100%, 50%)' }),
        boxSizing: 'border-box', minWidth: m.indicator.minWidth, height: m.indicator.height,
        paddingInline: m.indicator.padX, paddingBlock: m.indicator.padY, borderRadius: m.indicator.radius,
        backgroundColor: v.inverseSurface, color: v.inverseOnSurface,
        fontFamily: theme.typography.fontFamily, fontSize: m.indicator.size,
        lineHeight: m.indicator.line + 'px', fontWeight: m.indicator.weight,
        textAlign: 'center', whiteSpace: 'nowrap', pointerEvents: 'none' }}>{label}</span>}
    </div>
  );
}

export default M3CenteredSlider;
