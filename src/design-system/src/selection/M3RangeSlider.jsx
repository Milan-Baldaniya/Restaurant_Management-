import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3RangeSlider — the kit's RANGE slider (Expressive), set 3 of 3. HORIZONTAL ONLY: the file
   defines no vertical band for this set (E-finding — grep of /Sliders finds no
   "Orientation=Vertical" symbol in 11811…12347).
   TARGET VERIFIED AGAINST THE .fig FIRST: **60** symbols, 58008:11811…12347 —
   Size ×5 × State ×4 × Value(0 / −50 / +50), per size block in file order
   (E0,H0,P0,D0 · E−50,…,D−50 · E+50,…,D+50).

   ANATOMY — the family receipts (354 main · track 16/24/40/56/96 · cross max(44, track+12) ·
   handle 4×44 r2, pressed 2 · gap 6 · outer r16 / inner r2 · primary/secondary-container ·
   disabled .38/.12 · #289 end stop dots) PLUS the range receipts, all file-read:
   1. **TWO handles, active band between them, r2 on all four active corners.** Handle centres per
      Value variant (11811 / 11846 / 11883): 0 → (172, 182) — an EMPTY pair flanking the centre;
      −50 → (76, 177); +50 → (177, 274).
      **DISCREPANCY #290**: the outer handle of the ±50 symbols sits at 76 / 274, NOT the linear
      88.5 / 265.5 a −100…100 mapping gives — the pinned specimens follow the file's render (P1);
      the LIVE slider maps values linearly (the only coherent interactive model). Noted, ruled here.
   2. **Value=0 carries the kit's centred Track dot** (.Building Blocks/Track dot instance
      "Track dot - centered", 4 dp at 175…179): shown exactly when the empty pair flanks the
      centre. Its block fill is the shared library's stale blue rgb(11,87,208) with no override —
      token rule (#143 precedent): `primary`.
   3. **PRESSED pins the OUTER handle** — 11864 (−50): LEFT handle narrows to 2 and takes the Value
      indicator (label "-50", centred, 4 clear); 11828 (0) and 11901 (+50): the RIGHT handle
      narrows (left stays 4). The other handle never narrows.
   4. Stops block ships hidden; its dots are `on-secondary-container` on inactive and **white
      (on-primary) inside the active band** (dotFill receipts) — recorded for a future showStops.

   DRAG PHYSICS (live): pointer-down grabs the NEAREST handle and drags it (lo/hi clamp against
   each other); the dragged handle narrows and raises the indicator; keyboard arrows step the
   focused handle. Pinned specimens never move.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const RANGE_MEASURED = {
  length: 354, gap: 6,
  track: { xsmall: 16, small: 24, medium: 40, large: 56, xlarge: 96 },
  cross: (t) => Math.max(44, t + 12),
  handle: { w: 4, wPressed: 2, h: 44, r: 2 },
  radius: { outer: 16, inner: 2 },
  stop: { dot: 4, inset: 4 },
  centreDot: { size: 4, at: 175 },
  indicator: { minWidth: 48, height: 44, padX: 16, padY: 12, radius: 1000, clear: 4, size: 14, line: 20, weight: 500 },
  /* file handle-centre table per pinned Value variant (#290) */
  positions: { '0': [172, 182], '-50': [76, 177], '50': [177, 274] },
  pressedHandle: { '0': 'hi', '-50': 'lo', '50': 'hi' },
  pressedLabel: { '0': '0', '-50': '-50', '50': '50' }
};

export const RANGE_SIZES = ['xsmall', 'small', 'medium', 'large', 'xlarge'];
export const RANGE_STATES = ['enabled', 'hovered', 'pressed', 'disabled'];
export const RANGE_VALUES = [0, -50, 50];

export const RANGE_VARIANTS = [];
{
  const BLOCKS = {
    xsmall: [11811, 11820, 11828, 11837, 11846, 11855, 11864, 11874, 11883, 11892, 11901, 11911],
    small: [11920, 11929, 11937, 11946, 11955, 11964, 11973, 11983, 11992, 12001, 12010, 12020],
    medium: [12029, 12038, 12046, 12055, 12064, 12073, 12082, 12092, 12101, 12110, 12119, 12129],
    large: [12138, 12147, 12155, 12164, 12173, 12182, 12191, 12201, 12210, 12219, 12228, 12238],
    xlarge: [12247, 12256, 12264, 12273, 12282, 12291, 12300, 12310, 12319, 12328, 12337, 12347]
  };
  const ORDER = [['enabled', 0], ['hovered', 0], ['pressed', 0], ['disabled', 0],
    ['enabled', -50], ['hovered', -50], ['pressed', -50], ['disabled', -50],
    ['enabled', 50], ['hovered', 50], ['pressed', 50], ['disabled', 50]];
  for (const size of Object.keys(BLOCKS)) {
    BLOCKS[size].forEach((n, i) => RANGE_VARIANTS.push({
      node: '58008:' + n, orientation: 'horizontal', size, state: ORDER[i][0], value: ORDER[i][1] }));
  }
}

export function verifyRangeSlider() {
  const nodes = new Set(RANGE_VARIANTS.map((v) => v.node));
  const combos = new Set(RANGE_VARIANTS.map((v) => v.size + ':' + v.state + ':' + v.value));
  const ok = RANGE_VARIANTS.length === 60 && nodes.size === 60 && combos.size === 60 &&
    new Set(RANGE_VARIANTS.map((v) => v.size)).size === 5 &&
    new Set(RANGE_VARIANTS.map((v) => v.state)).size === 4 &&
    new Set(RANGE_VARIANTS.map((v) => v.value)).size === 3 &&
    RANGE_VARIANTS.every((v) => { const x = Number(v.node.split(':')[1]); return x >= 11811 && x <= 12347; });
  return { ok, count: 60, uniqueNodes: nodes.size, frame: '58008:11811…12347', verticalBand: 'none in the file' };
}

export function M3RangeSlider({
  size = 'medium',
  state,
  value,                       /* pinned variant key: 0 | -50 | 50 (with `state`) */
  lo: loProp = 0,
  hi: hiProp = 50,
  min = -100,
  max = 100,
  step = 1,
  disabled = false,
  reducedMotion,
  onChange,
  formatValue,
  node,
  ariaLabel = 'Range slider',
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const motion = theme.transitions;
  const m = RANGE_MEASURED;
  const prefersReduced = React.useMemo(() => typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false, []);
  const reduced = reducedMotion == null ? prefersReduced : !!reducedMotion;
  const pinned = state != null;
  const isDisabled = disabled || state === 'disabled';
  const [live, setLive] = React.useState({ lo: loProp, hi: hiProp });
  const [drag, setDrag] = React.useState(null); /* 'lo' | 'hi' while dragging */
  const rootRef = React.useRef(null);
  React.useEffect(() => { if (!drag) setLive({ lo: loProp, hi: hiProp }); }, [loProp, hiProp]);

  const track = m.track[size];
  const cross = m.cross(track);
  const key = pinned ? String(value == null ? 0 : value) : null;
  const toPx = (val) => (val - min) / (max - min) * m.length;
  const p = pinned ? m.positions[key] : [toPx(live.lo), toPx(live.hi)];
  const pressedWhich = pinned
    ? (state === 'pressed' ? m.pressedHandle[key] : null)
    : drag;
  const w = { lo: pressedWhich === 'lo' ? m.handle.wPressed : m.handle.w,
    hi: pressedWhich === 'hi' ? m.handle.wPressed : m.handle.w };
  const indicatorLabel = pinned ? m.pressedLabel[key]
    : formatValue ? formatValue(drag === 'lo' ? live.lo : live.hi)
    : String(drag === 'lo' ? live.lo : live.hi);
  const showIndicator = pressedWhich != null;
  const trackOff = (cross - track) / 2;
  const handleOff = (cross - m.handle.h) / 2;
  const g = m.gap;

  /* segments — px, the file's absolute model */
  const leftLen = Math.max(0, p[0] - w.lo / 2 - g);
  const activeStart = p[0] + w.lo / 2 + g, activeEnd = p[1] - w.hi / 2 - g;
  const activeLen = Math.max(0, activeEnd - activeStart);
  const rightStart = p[1] + w.hi / 2 + g;
  const rightLen = Math.max(0, m.length - rightStart);
  const dotVisible = activeLen <= 0 &&
    p[0] + w.lo / 2 < m.centreDot.at && p[1] - w.hi / 2 > m.centreDot.at + m.centreDot.size;

  const posToValue = (e) => {
    const r = rootRef.current.getBoundingClientRect();
    const f = (e.clientX - r.left) / r.width;
    const raw = min + Math.min(1, Math.max(0, f)) * (max - min);
    return Math.round(raw / step) * step;
  };
  const apply = (which, val) => setLive((s) => {
    const n = which === 'lo' ? { lo: Math.min(val, s.hi), hi: s.hi } : { lo: s.lo, hi: Math.max(val, s.lo) };
    if (onChange) onChange(n.lo, n.hi);
    return n;
  });
  const startDrag = (e) => { if (pinned || isDisabled) return;
    if (e.currentTarget.setPointerCapture) { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ } }
    const val = posToValue(e);
    const which = Math.abs(toPx(val) - p[0]) <= Math.abs(toPx(val) - p[1]) ? 'lo' : 'hi';
    setDrag(which); apply(which, val); };
  const moveDrag = (e) => { if (pinned || isDisabled || !drag) return; apply(drag, posToValue(e)); };
  const endDrag = () => { if (!pinned) setDrag(null); };
  const keyFor = (which) => (e) => { if (pinned || isDisabled) return;
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? step : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -step : 0;
    if (d) { e.preventDefault(); apply(which, Math.min(max, Math.max(min, (which === 'lo' ? live.lo : live.hi) + d))); } };

  const ink = isDisabled ? v.onSurface : v.primary;
  const activeAlpha = isDisabled ? 0.38 : 1;
  const inactiveBg = isDisabled ? v.onSurface : v.secondaryContainer;
  const inactiveAlpha = isDisabled ? 0.12 : 1;
  const rO = m.radius.outer, rI = m.radius.inner;
  const transition = reduced || drag ? undefined
    : spatialTransition(theme, 'all', 'fast');

  const seg = (kind, end, start, len) => len <= 0 ? null : (
    <div key={kind + end} data-m3-slider-track={kind} data-m3-seg-end={end} style={{
      position: 'absolute', left: start, top: trackOff, width: len, height: track,
      boxSizing: 'border-box', overflow: 'hidden', transition,
      borderRadius: kind === 'active' ? rI + 'px'
        : end === 'outer-start' ? rO + 'px ' + rI + 'px ' + rI + 'px ' + rO + 'px'
        : rI + 'px ' + rO + 'px ' + rO + 'px ' + rI + 'px',
      backgroundColor: kind === 'active' ? ink : inactiveBg,
      opacity: kind === 'active' ? activeAlpha : inactiveAlpha }}>
      {kind === 'inactive' && len >= m.stop.dot + m.stop.inset * 2 && <span data-m3-stop-end="" style={{
        position: 'absolute', top: '50%', transform: 'translateY(-50%)',
        [end === 'outer-start' ? 'left' : 'right']: m.stop.inset,
        width: m.stop.dot, height: m.stop.dot, borderRadius: m.stop.dot,
        backgroundColor: isDisabled ? v.onSurface : v.onSecondaryContainer }} />}
    </div>
  );

  const handle = (which, px) => (
    <span key={which}
      role="slider"
      aria-label={ariaLabel + (which === 'lo' ? ' minimum' : ' maximum')}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={pinned ? (which === 'lo' ? Math.min(0, Number(key)) : Math.max(0, Number(key))) : (which === 'lo' ? live.lo : live.hi)}
      aria-orientation="horizontal"
      aria-disabled={isDisabled ? 'true' : undefined}
      tabIndex={pinned || isDisabled ? undefined : 0}
      onKeyDown={keyFor(which)}
      data-m3-slider-handle={which}
      style={{ position: 'absolute', left: px - w[which] / 2, top: handleOff,
        width: w[which], height: m.handle.h, borderRadius: m.handle.r,
        backgroundColor: ink, opacity: activeAlpha, transition, outline: 'none' }} />
  );

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={ariaLabel}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      data-m3-range-slider={size}
      data-m3-size={size}
      data-m3-state={pinned ? state : drag ? 'pressed' : 'enabled'}
      data-m3-value={pinned ? key : ''}
      data-m3-lo={pinned ? Math.min(0, Number(key)) : live.lo}
      data-m3-hi={pinned ? Math.max(0, Number(key)) : live.hi}
      data-m3-node={node}
      style={{ boxSizing: 'border-box', position: 'relative', width: m.length, height: cross,
        cursor: pinned || isDisabled ? undefined : 'pointer', outline: 'none',
        touchAction: 'none', ...style }}
      {...rest}
    >
      {seg('inactive', 'outer-start', 0, leftLen)}
      {seg('active', 'inner', activeStart, activeLen)}
      {seg('inactive', 'outer-end', rightStart, rightLen)}
      {dotVisible && <span data-m3-centre-dot="" style={{ position: 'absolute',
        left: m.centreDot.at, top: cross / 2 - m.centreDot.size / 2,
        width: m.centreDot.size, height: m.centreDot.size, borderRadius: m.centreDot.size,
        backgroundColor: isDisabled ? v.onSurface : v.primary, opacity: activeAlpha }} />}
      {handle('lo', p[0])}
      {handle('hi', p[1])}
      {showIndicator && <span data-m3-value-indicator="" style={{ position: 'absolute',
        left: pressedWhich === 'lo' ? p[0] : p[1],
        top: handleOff - m.indicator.height - m.indicator.clear, transform: 'translateX(-50%)',
        boxSizing: 'border-box', minWidth: m.indicator.minWidth, height: m.indicator.height,
        paddingInline: m.indicator.padX, paddingBlock: m.indicator.padY, borderRadius: m.indicator.radius,
        backgroundColor: v.inverseSurface, color: v.inverseOnSurface,
        fontFamily: theme.typography.fontFamily, fontSize: m.indicator.size,
        lineHeight: m.indicator.line + 'px', fontWeight: m.indicator.weight,
        textAlign: 'center', whiteSpace: 'nowrap', pointerEvents: 'none' }}>{indicatorLabel}</span>}
    </div>
  );
}

export default M3RangeSlider;
