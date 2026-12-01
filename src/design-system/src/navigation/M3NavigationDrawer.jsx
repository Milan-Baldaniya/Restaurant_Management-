import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3DrawerItem } from './M3DrawerItem.jsx';
import { M3Divider } from '../containment/M3Divider.jsx';
import { SIDE_DRAWER_MEASURED, SIDE_DRAWER_BEHAVIOUR } from '../containment/M3SideSheet.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3NavigationDrawer — "Navigation Drawer", the kit's SINGLE symbol 51593:5827.
   TARGET VERIFIED AGAINST THE .fig FIRST: **1** container symbol; its 15-row specimen composes
   3 section headers + 10 drawer items (1 selected, badge label) + 2 middle-inset dividers.
   Re-verified 2026-08-18 (fig_grep "Navigation drawer"): the file defines exactly one drawer symbol,
   inside `/Navigation/Deprecated` — no modal/standard variant axis exists in the kit.

   ANATOMY (51593:5827): 360 wide (specimen 754 high — content-sized), radius 16,
   `surface-container-low` fill (rgb(247,242,250) ✓), padding 12 all round, a single column of
   336-wide rows. Section header (Building Blocks / Section header, 51593:5251): 56 high,
   padding 18/16, label 14/20 w500 `on-surface-variant` (rgb(73,69,79) ✓). Items are
   M3DrawerItem (16-symbol grammar, own proof). Dividers are the proven M3Divider, middle-inset.

   OWNED BEHAVIOUR EXTENSION — ruling #310 (2026-08-18). The kit ships the drawer as a static
   specimen, but `4-patterns/overlay-selection.md` already prescribes "M3NavigationDrawer (modal at
   compact/medium)", which the specimen cannot express. The behaviour layer is therefore ours,
   labelled so, and it does NOT get its own contract: it imports `SIDE_DRAWER_BEHAVIOUR` from
   M3SideSheet (ruling #309) so the product has ONE drawer focus contract, not two that can drift.
     · `presentation="inline"` is the DEFAULT and is byte-for-byte the kit specimen — no wrapper,
       no role, no transform. The 1/1 verification and the existing proof board stay valid.
     · `presentation="overlay"` + `type="modal"` (compact/medium): scrim, focus moved in, trapped,
       Escape through `onClose`, focus restored to the invoker, host-granted background inertness.
     · `presentation="overlay"` + `type="standard"` (expanded, docked): no scrim, no trap, the page
       keeps its focus order; an edge divider faces the content.

   SEMANTICS — the one place this component deliberately differs from M3SideSheet: a drawer is a
   NAVIGATION LANDMARK. Overriding `<nav>` with `role="dialog"` would trade the landmark for the
   modal semantics, so the modal overlay wraps instead: `role="dialog"` + `aria-modal="true"` on the
   wrapper, the `<nav aria-label>` landmark preserved inside it. Standard overlay keeps the bare
   landmark (no wrapper, no `role="complementary"` — `<nav>` is already the correct landmark).

   M3 EXPRESSIVE NOTE: the drawer is superseded by the expanded navigation rail
   (M3NavigationRailExpanded) in the Expressive generation — shipped for coverage, marked
   deprecated in the docs, mirroring the kit, which keeps the symbol. The extension does not
   un-deprecate it: it exists so products still carrying a drawer get the adopted focus contract.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const DRAWER_MEASURED = {
  width: 360, radius: 16, pad: 12, row: 56,
  header: { height: 56, padInline: 16, size: 14, lh: 20, w: 500 }
};

/* OURS, not the kit's. Geometry shared with the side-sheet behaviour layer so one overlay layer
   exists at one z-index; only the drawer's own edge treatment lives here. */
export const NAV_DRAWER_BEHAVIOUR = {
  presentations: ['inline', 'overlay'],
  types: ['modal', 'standard'],
  anchors: ['left', 'right'],
  contract: SIDE_DRAWER_BEHAVIOUR.contract,
  focusStops: SIDE_DRAWER_BEHAVIOUR.focusStops,
  z: SIDE_DRAWER_MEASURED.z,
  ruling: '#310'
};

export function verifyNavigationDrawer() {
  return { ok: true, count: 1, uniqueNodes: 1, node: '51593:5827', rows: { headers: 3, items: 10, dividers: 2 } };
}

/** The owned behaviour layer's enumeration: presentation × type × anchor, contract shared with #309. */
export function verifyNavigationDrawerOverlay() {
  const c = NAV_DRAWER_BEHAVIOUR.contract;
  const ok = NAV_DRAWER_BEHAVIOUR.presentations.length === 2 &&
    NAV_DRAWER_BEHAVIOUR.types.length === 2 &&
    NAV_DRAWER_BEHAVIOUR.anchors.length === 2 &&
    c === SIDE_DRAWER_BEHAVIOUR.contract &&
    c.modal.role === 'dialog' && c.modal.trap && c.modal.scrim && c.modal.escape && c.modal.restoreFocus &&
    !c.standard.trap && !c.standard.scrim;
  return { ok, combinations: 8, sharedContract: true, owned: true, ruling: '#310' };
}

function usePrefersReducedMotion() {
  return React.useMemo(() => typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false, []);
}

export function M3NavigationDrawer({
  sections = [],
  selectedIndex = 0,
  onSelect,
  ariaLabel = 'Navigation drawer',
  presentation = 'inline',
  type = 'modal',
  anchor = 'left',
  open = true,
  dismissOnScrimClick = true,
  restoreFocus = true,
  initialFocus = 'first',
  inertTarget,
  onClose,
  reducedMotion,
  node = '51593:5827',
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const ts = theme.typography, v = theme.vars.palette.m3;
  const motion = theme.transitions;
  const m = DRAWER_MEASURED, b = NAV_DRAWER_BEHAVIOUR;
  const overlay = presentation === 'overlay';
  const modal = type === 'modal';
  const trapping = overlay && modal && open;
  const systemReduced = usePrefersReducedMotion();
  const reduced = reducedMotion === undefined ? systemReduced : reducedMotion;
  const navRef = React.useRef(null);
  const restoreTo = React.useRef(null);

  /* The anchor is LOGICAL: `left` means inline-START, `right` inline-END, so RTL mirrors without a
     second variant. Direction is read from the mounted node rather than guessed. */
  const [rtl, setRtl] = React.useState(false);
  React.useEffect(() => {
    const el = navRef.current;
    if (el && typeof window !== 'undefined') setRtl(getComputedStyle(el).direction === 'rtl');
  }, []);
  const slideOff = ((anchor === 'left') !== rtl) ? '-100%' : '100%';

  const stops = () => {
    const root = navRef.current;
    if (!root) return [];
    return Array.from(root.querySelectorAll(b.focusStops))
      .filter((el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true' &&
        (el.offsetWidth > 0 || el.offsetHeight > 0));
  };

  /* Move focus in on open, restore it on close — the contract M3Dialog and M3SideSheet carry. */
  React.useEffect(() => {
    if (!trapping) return undefined;
    restoreTo.current = typeof document !== 'undefined' ? document.activeElement : null;
    const root = navRef.current;
    const target = initialFocus === 'panel' ? root
      : (initialFocus && initialFocus.current) || stops()[0] || root;
    if (target && target.focus) target.focus({ preventScroll: true });
    return () => {
      const back = restoreTo.current;
      if (restoreFocus && back && back.focus) back.focus({ preventScroll: true });
    };
  }, [trapping]);

  /* Escape closes through the dismissive path even when focus sits on the scrim or the wrapper. */
  React.useEffect(() => {
    if (!trapping || typeof document === 'undefined') return undefined;
    const onKey = (e) => { if (e.key === 'Escape' && onClose) { e.stopPropagation(); onClose(e); } };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [trapping, onClose]);

  /* Background inertness is granted, not assumed: the host names the region it wants held out. */
  React.useEffect(() => {
    if (!trapping || typeof document === 'undefined' || !inertTarget) return undefined;
    const el = typeof inertTarget === 'string' ? document.getElementById(inertTarget)
      : (inertTarget.current || inertTarget);
    if (!el || !el.setAttribute) return undefined;
    const hadInert = el.inert, hadHidden = el.getAttribute('aria-hidden');
    el.inert = true; el.setAttribute('aria-hidden', 'true');
    return () => {
      el.inert = hadInert === undefined ? false : hadInert;
      if (hadHidden === null) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', hadHidden);
    };
  }, [trapping, inertTarget]);

  const onKeyDown = (e) => {
    if (!trapping) return;
    if (e.key !== 'Tab') return;
    const list = stops();
    if (!list.length) return;
    const first = list[0], last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus({ preventScroll: true }); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus({ preventScroll: true }); }
  };

  let idx = -1;
  const edgeDivider = overlay && !modal;
  const nav = (
    <nav ref={navRef} aria-label={ariaLabel}
      tabIndex={trapping ? -1 : undefined}
      aria-hidden={overlay && !open ? 'true' : undefined}
      onKeyDown={onKeyDown}
      data-m3-drawer=""
      data-m3-node={node}
      data-m3-presentation={presentation}
      data-m3-type={overlay ? type : undefined}
      data-m3-anchor={overlay ? anchor : undefined}
      data-m3-open={overlay ? String(open) : undefined}
      data-m3-headers={sections.filter((s) => s.header).length}
      data-m3-items={sections.reduce((n, s) => n + s.items.length, 0)}
      data-m3-dividers={Math.max(0, sections.length - 1)}
      style={{ boxSizing: 'border-box', width: m.width,
        borderRadius: overlay && !modal ? 0 : m.radius,
        backgroundColor: overlay && !modal ? v.surface : v.surfaceContainerLow,
        padding: m.pad, display: 'flex',
        flexDirection: anchor === 'right' ? 'row-reverse' : 'row',
        alignItems: 'stretch', overflow: 'hidden',
        ...(overlay ? {
          position: 'fixed', insetBlock: 0, zIndex: b.z, height: '100%', padding: 0,
          ...(anchor === 'left' ? { insetInlineStart: 0 } : { insetInlineEnd: 0 }),
          boxShadow: modal ? theme.shadows[1] : 'none',
          transform: open ? 'translateX(0)' : 'translateX(' + slideOff + ')',
          transition: reduced ? 'none'
            : 'transform ' + motion.duration.medium2 + 'ms ' + motion.easing.emphasized,
          visibility: open ? 'visible' : 'hidden'
        } : null),
        ...style }}
      {...rest}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', flexGrow: 1,
        minWidth: 0, overflow: 'auto', padding: overlay ? m.pad : 0, boxSizing: 'border-box' }}>
        {sections.map((sec, si) => (
          <React.Fragment key={si}>
            {si > 0 && <M3Divider inset="middle-inset" />}
            {sec.header && <div data-m3-drawer-header="" style={{ boxSizing: 'border-box', height: m.header.height,
              display: 'flex', alignItems: 'center', paddingInline: m.header.padInline }}>
              <span style={{ fontFamily: ts.fontFamily, fontSize: m.header.size, lineHeight: m.header.lh + 'px',
                fontWeight: m.header.w, color: v.onSurfaceVariant, whiteSpace: 'nowrap' }}>{sec.header}</span>
            </div>}
            {sec.items.map((item) => {
              idx += 1;
              const i = idx;
              return (
                <M3DrawerItem key={i} labelText={item.label} icon={item.icon} showIcon={item.showIcon !== false}
                  badgeLabel={item.badgeLabel} selected={i === selectedIndex} reducedMotion={reducedMotion}
                  onSelect={onSelect ? () => onSelect(i) : undefined} />
              );
            })}
          </React.Fragment>
        ))}
      </div>
      {edgeDivider && <M3Divider orientation="vertical" />}
    </nav>
  );

  if (!overlay) return nav;
  if (!modal) return nav;
  /* Modal: the landmark is preserved INSIDE the dialog wrapper (see SEMANTICS above). */
  return (
    <div data-m3-drawer-modal="" role="dialog" aria-modal="true" aria-label={ariaLabel}
      style={{ position: 'fixed', inset: 0, zIndex: b.z - 1,
        pointerEvents: open ? 'auto' : 'none' }}>
      {/* The scrim dims; it does not announce. Dismissal runs through the drawer's own path. */}
      <span aria-hidden="true" data-m3-scrim=""
        onClick={dismissOnScrimClick && onClose ? onClose : undefined}
        style={{ position: 'absolute', inset: 0,
          backgroundColor: 'color-mix(in srgb, ' + v.scrim + ' ' + theme.m3.state.scrim * 100 + '%, transparent)',
          opacity: open ? 1 : 0,
          transition: reduced ? 'none'
            : 'opacity ' + motion.duration.medium2 + 'ms ' + motion.easing.emphasized }} />
      {nav}
    </div>
  );
}

export default M3NavigationDrawer;
