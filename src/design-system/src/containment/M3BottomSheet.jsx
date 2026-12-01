import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3BottomSheet — the kit's "Bottom sheets" set.
   TARGET VERIFIED AGAINST THE .fig FIRST: **2** symbols — Modal=True (51827:5863) /
   Modal=False (51827:5860) — plus the 2 content building blocks
   `Building Blocks/Bottom sheets/Content` Layout=Slot/Empty (57314:35894/35895), folded in as
   the `layout` prop.

   ANATOMY (both 412×480 specimens, sheet bottom-anchored): radius 28, `surface-container-low`
   (rgb(247,242,250) ✓); header 36 (pad 16) holding the 32×4 r100 drag handle in `outline` ink
   (rgb(121,116,126) ✓, optional via showDragHandle); content fills (specimen 444).
   Modal=False carries the level-3 shadow the file draws
   (0 4px 8px 3px rgba(0,0,0,.15) + 0 1px 3px rgba(0,0,0,.3)); Modal=True sits over a scrim the
   CONSUMER owns (the symbol ships none).

   DRAG + SNAP PHYSICS (live, the standing contract): the handle header is a pointer-drag target.
   Height snaps to the nearest of `snapPoints` (fractions of expandedHeight) on release, animated
   on the emphasized/medium tokens; while dragging it tracks the pointer 1:1. Pinned specimens
   (heightFraction prop) never animate; prefers-reduced-motion snaps without animation.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const BOTTOM_SHEET_MEASURED = {
  width: 412, specimen: 480, radius: 28,
  header: { height: 36, pad: 16 }, handle: { w: 32, h: 4, r: 100 },
  shadow: '0px 4px 8px 3px rgba(0,0,0,0.15), 0px 1px 3px 0px rgba(0,0,0,0.3)'
};

export const BOTTOM_SHEET_VARIANTS = [
  { node: '51827:5863', modal: true }, { node: '51827:5860', modal: false }
];
export const BOTTOM_SHEET_CONTENT_VARIANTS = [
  { node: '57314:35894', layout: 'empty' }, { node: '57314:35895', layout: 'slot' }
];

export function verifyBottomSheet() {
  const nodes = new Set(BOTTOM_SHEET_VARIANTS.map((v) => v.node).concat(BOTTOM_SHEET_CONTENT_VARIANTS.map((v) => v.node)));
  return { ok: nodes.size === 4 && BOTTOM_SHEET_VARIANTS.length === 2, count: 4, uniqueNodes: nodes.size,
    frame: '51827:5860/5863 + 57314:35894/35895' };
}

export function M3BottomSheet({
  modal = true,
  layout = 'empty',
  showDragHandle = true,
  expandedHeight = 480,
  snapPoints = [0.35, 1],
  initialSnap = 1,
  heightFraction,
  reducedMotion,
  onSnap,
  node,
  ariaLabel = 'Bottom sheet',
  style,
  children,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const motion = theme.transitions;
  const m = BOTTOM_SHEET_MEASURED;
  const prefersReduced = React.useMemo(() => typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false, []);
  const reduced = reducedMotion == null ? prefersReduced : !!reducedMotion;
  const pinned = heightFraction != null;
  const [frac, setFrac] = React.useState(pinned ? heightFraction : (snapPoints[initialSnap] != null ? snapPoints[initialSnap] : 1));
  const [dragging, setDragging] = React.useState(false);
  const drag = React.useRef(null);

  const startDrag = (e) => {
    if (pinned) return;
    if (e.currentTarget.setPointerCapture) { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer (proof drag) — capture unavailable */ } }
    drag.current = { y: e.clientY, frac };
    setDragging(true);
  };
  const moveDrag = (e) => {
    if (pinned || !drag.current) return;
    const d = drag.current;
    const next = Math.min(1, Math.max(0.1, d.frac + (d.y - e.clientY) / expandedHeight));
    setFrac(next);
  };
  const endDrag = () => {
    if (pinned || !drag.current) return;
    drag.current = null;
    setDragging(false);
    setFrac((f) => {
      const snap = snapPoints.reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a), snapPoints[0]);
      if (onSnap) onSnap(snapPoints.indexOf(snap));
      return snap;
    });
  };

  const h = Math.round((pinned ? heightFraction : frac) * expandedHeight);
  return (
    <section
      role="dialog"
      aria-modal={modal ? 'true' : undefined}
      aria-label={ariaLabel}
      data-m3-bottom-sheet={modal ? 'modal' : 'standard'}
      data-m3-layout={layout}
      data-m3-height-frac={String(Math.round((pinned ? heightFraction : frac) * 100) / 100)}
      data-m3-dragging={String(dragging)}
      data-m3-node={node}
      style={{ boxSizing: 'border-box', width: m.width, height: h, borderRadius: m.radius,
        overflow: 'hidden', backgroundColor: v.surfaceContainerLow,
        boxShadow: modal ? 'none' : m.shadow,
        display: 'flex', flexDirection: 'column', alignItems: 'stretch',
        transition: dragging || pinned || reduced ? 'none'
          : 'height ' + motion.duration.medium2 + 'ms ' + motion.easing.emphasized, ...style }}
      {...rest}
    >
      <div data-m3-bottom-sheet-header="" onPointerDown={startDrag} onPointerMove={moveDrag}
        onPointerUp={endDrag} onPointerCancel={endDrag}
        style={{ boxSizing: 'border-box', height: 36, minHeight: 36, padding: m.header.pad,
          display: 'flex', alignItems: 'center',
          justifyContent: 'center', flexShrink: 0, cursor: pinned ? undefined : 'grab',
          touchAction: 'none' }}>
        {showDragHandle && <span data-m3-drag-handle="" style={{ width: m.handle.w, height: m.handle.h,
          borderRadius: m.handle.r, backgroundColor: v.outline, flexShrink: 0 }} />}
      </div>
      <div data-m3-bottom-sheet-content="" data-m3-layout={layout} style={{ flexGrow: 1, minHeight: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'stretch', overflow: 'auto' }}>
        {layout === 'slot'
          ? <div data-m3-slot="" style={{ flexGrow: 1, alignSelf: 'stretch', margin: 24, borderRadius: 16,
              border: '2px dashed ' + v.outlineVariant, minHeight: 80 }} />
          : children}
      </div>
    </section>
  );
}

export default M3BottomSheet;
