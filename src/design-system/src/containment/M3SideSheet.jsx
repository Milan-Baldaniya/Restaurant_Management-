import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3IconButton } from '../actions/M3IconButton.jsx';
import { M3Button } from '../actions/M3Button.jsx';
import { M3Divider } from './M3Divider.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3SideSheet — the kit's "Side sheets" set, extended into the full STANDARD DRAWER family.

   TARGET VERIFIED AGAINST THE .fig FIRST: **4** symbols — Type(Modal/Standard) × Show back(T/F),
   53198:27852/27862/27873/27884 — plus the 2 content building blocks
   `Building Blocks/Side sheets/Content` Layout=Slot/Empty (57314:35887/35889), folded in as the
   `layout` prop (slot placeholder | children). 6/6. `verifySideSheet()` re-asserts the enumeration.
   RE-VERIFIED against the .fig 2026-08-18: the Sheets page ships exactly 4 side-sheet symbols
   (Type=Modal/Standard × Show back=True/False) + the Content block, and 53198:27862 reads back
   320×700, maxWidth 400, radius 16, bg rgb(247,242,250), pad-bottom 20, header 76 pad
   "12px 12px 16px 4px", back affordance 48 — every value below unchanged.

   ANATOMY: 320 wide (max 400), specimen 700 high, pad-bottom 20.
   · Modal (27852/27862): radius 16, `surface-container-low` (rgb(247,242,250) ✓), no edge divider.
   · Standard (27873/27884): radius 0, `surface` (rgb(254,247,255) ✓), a full-height VERTICAL
     M3Divider on the leading edge (the file's 1×701 rule).
   Header 76, pad 12/12/16/(4 with back · 24 without): optional `arrow_back` standard icon-button
   48, headline 22/28 w400 `on-surface-variant` (rgb(73,69,79) ✓) grows, `close` icon-button 48.
   Actions (both types in the file): 1 dp full-width divider + a 60-high row pad 12/24 holding the
   filled "Save" + outlined "Cancel" M3Buttons (48 high).

   ── OWNED EXTENSION, ruling #309 (2026-08-18): the DRAWER BEHAVIOUR LAYER ────────────────────
   The kit ships the side sheet as STATIC SPECIMENS: no scrim, no focus contract, no anchor, no
   open/closed state. Enterprise work needs the right-anchored panel that carries an entity's
   detail or edit form without leaving the page, so the behaviour is built here as ours — labelled
   so, kept in its own `SIDE_DRAWER_MEASURED`/`SIDE_DRAWER_BEHAVIOUR` tables so the kit's measured record
   stays pristine — implementing already-adopted standards rather than inventing local ones:
     · overlay/inline choice per 5-interaction/overlay-selection.md (drawer = focused sub-task
       beside retained context; dialog = decision that blocks; page = primary navigation),
     · focus contract identical to M3Dialog's (#189 precedent): move in, trap, Escape through the
       dismissive path, restore on close,
     · `presentation="inline"` is the DEFAULT and is byte-for-byte the kit specimen — the proof
       board's A1 (`<aside>` + non-empty name) and G1 geometry are unchanged by this extension.

   SEMANTICS. Modal drawer: `role="dialog"` + `aria-modal="true"` while open (overlay only — an
   inline specimen is not modal and must not claim to be), scrim inert to AT, focus trapped,
   Escape closing through `onClose`, focus restored to the invoker. Standard/docked drawer:
   `role="complementary"`, no scrim, no trap, page keeps its focus order. Both are named by their
   title: the accessible name is the title STRING (`aria-label`), not `aria-labelledby` — the kit
   truncates a long headline with an ellipsis, and a name must not inherit that clipping.
   Background inertness is the host's to grant; `inertTarget` wires it when the host names the
   region (property `inert` + `aria-hidden`, both restored on close).
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const SIDE_SHEET_MEASURED = {
  width: 320, maxWidth: 400, padBottom: 20, radius: 16,
  header: { height: 76, padWithBack: '12px 12px 16px 4px', padNoBack: '12px 12px 16px 24px' },
  headline: { size: 22, lh: 28, w: 400 },
  actions: { row: 60, pad: '12px 24px' }
};

/* OURS, not the kit's — the behaviour layer's own geometry. */
export const SIDE_DRAWER_MEASURED = {
  z: 1200,
  headerMin: 76,
  avatar: 40,
  iconStop: 48
};

export const SIDE_DRAWER_BEHAVIOUR = {
  presentations: ['inline', 'overlay'],
  anchors: ['right', 'left'],
  /** Modal: dialog semantics + scrim + trap. Standard: complementary landmark, page keeps focus. */
  contract: {
    modal: { role: 'dialog', ariaModal: true, scrim: true, trap: true, escape: true, restoreFocus: true },
    standard: { role: 'complementary', ariaModal: false, scrim: false, trap: false, escape: false, restoreFocus: false }
  },
  focusStops: 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
};

export const SIDE_SHEET_VARIANTS = [
  { node: '53198:27852', type: 'modal', showBack: false },
  { node: '53198:27862', type: 'modal', showBack: true },
  { node: '53198:27873', type: 'standard', showBack: false },
  { node: '53198:27884', type: 'standard', showBack: true }
];
export const SIDE_SHEET_CONTENT_VARIANTS = [
  { node: '57314:35887', layout: 'slot' }, { node: '57314:35889', layout: 'empty' }
];

export function verifySideSheet() {
  const nodes = new Set(SIDE_SHEET_VARIANTS.map((v) => v.node).concat(SIDE_SHEET_CONTENT_VARIANTS.map((v) => v.node)));
  const ok = nodes.size === 6 &&
    new Set(SIDE_SHEET_VARIANTS.map((v) => v.type)).size === 2 &&
    new Set(SIDE_SHEET_VARIANTS.map((v) => String(v.showBack))).size === 2 &&
    new Set(SIDE_SHEET_VARIANTS.map((v) => v.type + ':' + v.showBack)).size === 4;
  return { ok, count: 6, uniqueNodes: nodes.size, frame: '53198:27852…27884 + 57314:35887/35889' };
}

/** The owned behaviour layer's own enumeration: presentation × anchor × type, plus the contract. */
export function verifyDrawer() {
  const c = SIDE_DRAWER_BEHAVIOUR.contract;
  const ok = SIDE_DRAWER_BEHAVIOUR.presentations.length === 2 &&
    SIDE_DRAWER_BEHAVIOUR.anchors.length === 2 &&
    c.modal.role === 'dialog' && c.modal.trap && c.modal.scrim && c.modal.escape && c.modal.restoreFocus &&
    c.standard.role === 'complementary' && !c.standard.trap && !c.standard.scrim;
  return { ok, count: 4, combinations: SIDE_DRAWER_BEHAVIOUR.presentations.length * SIDE_DRAWER_BEHAVIOUR.anchors.length,
    owned: true, ruling: '#309' };
}

function SlotFill({ v }) {
  return (
    <div data-m3-slot="" style={{ flexGrow: 1, alignSelf: 'stretch', margin: 24, borderRadius: 16,
      border: '2px dashed ' + v.outlineVariant, display: 'flex', alignItems: 'center',
      justifyContent: 'center', color: v.onSurfaceVariant, minHeight: 120 }} />
  );
}

function usePrefersReducedMotion() {
  return React.useMemo(() => typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false, []);
}

export function M3SideSheet({
  type = 'modal',
  showBack = false,
  layout = 'empty',
  headline = 'Title',
  subtitle,
  avatar,
  tabs,
  showClose = true,
  showActions = true,
  actions,
  primaryLabel = 'Save',
  secondaryLabel = 'Cancel',
  presentation = 'inline',
  anchor = 'right',
  open = true,
  dismissOnScrimClick = true,
  restoreFocus = true,
  initialFocus = 'first',
  inertTarget,
  reducedMotion,
  onBack,
  onClose,
  onPrimary,
  onSecondary,
  height,
  node,
  ariaLabel,
  style,
  children,
  ...rest
}) {
  const theme = useM3Theme();
  const ts = theme.typography, v = theme.vars.palette.m3, sp = theme.m3.spacing;
  const motion = theme.transitions;
  const m = SIDE_SHEET_MEASURED, d = SIDE_DRAWER_MEASURED;
  const modal = type === 'modal';
  const overlay = presentation === 'overlay';
  const systemReduced = usePrefersReducedMotion();
  const reduced = reducedMotion === undefined ? systemReduced : reducedMotion;
  const panelRef = React.useRef(null);
  const restoreTo = React.useRef(null);
  const trapping = modal && overlay && open;
  /* The anchor is LOGICAL (side-sheets.md: "don't anchor with `right` — it breaks RTL"): `right`
     means inline-END, `left` inline-START. The slide direction therefore flips with `direction`,
     read from the mounted node rather than guessed. */
  const [rtl, setRtl] = React.useState(false);
  React.useEffect(() => {
    const el = panelRef.current;
    if (el && typeof window !== 'undefined') setRtl(getComputedStyle(el).direction === 'rtl');
  }, []);
  const slideOff = ((anchor === 'right') !== rtl) ? '100%' : '-100%';

  const stops = () => {
    const root = panelRef.current;
    if (!root) return [];
    return Array.from(root.querySelectorAll(SIDE_DRAWER_BEHAVIOUR.focusStops))
      .filter((el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true' &&
        (el.offsetWidth > 0 || el.offsetHeight > 0));
  };

  /* Move focus in on open, restore it on close — the same contract M3Dialog carries. */
  React.useEffect(() => {
    if (!trapping) return undefined;
    restoreTo.current = typeof document !== 'undefined' ? document.activeElement : null;
    const root = panelRef.current;
    const target = initialFocus === 'panel' ? root
      : (initialFocus && initialFocus.current) || stops()[0] || root;
    if (target && target.focus) target.focus({ preventScroll: true });
    return () => {
      const back = restoreTo.current;
      if (restoreFocus && back && back.focus) back.focus({ preventScroll: true });
    };
  }, [trapping]);

  /* Escape closes through the dismissive path even when focus sits on the scrim or the panel box. */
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

  const headPad = showBack ? m.header.padWithBack : m.header.padNoBack;
  const hasHeadStack = !!subtitle;

  const panel = (
    <aside
      ref={panelRef}
      tabIndex={trapping ? -1 : undefined}
      role={overlay ? (modal ? 'dialog' : 'complementary') : undefined}
      aria-modal={trapping ? 'true' : undefined}
      aria-label={ariaLabel || headline}
      aria-hidden={overlay && !open ? 'true' : undefined}
      onKeyDown={onKeyDown}
      data-m3-side-sheet={type}
      data-m3-show-back={String(showBack)}
      data-m3-presentation={presentation}
      data-m3-anchor={overlay ? anchor : undefined}
      data-m3-open={overlay ? String(open) : undefined}
      data-m3-node={node}
      style={{ boxSizing: 'border-box', width: m.width, maxWidth: m.maxWidth,
        height: overlay ? '100%' : height,
        borderRadius: modal ? m.radius : 0,
        backgroundColor: modal ? v.surfaceContainerLow : v.surface,
        display: 'flex', flexDirection: 'row', alignItems: 'stretch', overflow: 'hidden',
        ...(overlay ? {
          position: 'fixed', insetBlock: 0, zIndex: d.z,
          ...(anchor === 'right' ? { insetInlineEnd: 0 } : { insetInlineStart: 0 }),
          boxShadow: modal ? theme.shadows[1] : 'none',
          transform: open ? 'translateX(0)' : 'translateX(' + slideOff + ')',
          transition: reduced ? 'none'
            : 'transform ' + motion.duration.medium2 + 'ms ' + motion.easing.emphasized,
          visibility: open ? 'visible' : 'hidden'
        } : null),
        ...style }}
      {...rest}
    >
      {!modal && <M3Divider orientation="vertical" />}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', flexGrow: 1,
        minWidth: 0, paddingBottom: m.padBottom, boxSizing: 'border-box' }}>
        <div data-m3-side-sheet-header="" style={{ boxSizing: 'border-box',
          height: hasHeadStack ? 'auto' : m.header.height, minHeight: d.headerMin,
          display: 'flex', alignItems: 'flex-start', padding: headPad, flexShrink: 0 }}>
          {showBack && <M3IconButton generation="standard" icon="ArrowBack" label="Back" onClick={onBack} />}
          {avatar && <div data-m3-side-sheet-avatar="" style={{ flexShrink: 0, display: 'flex',
            alignItems: 'center', height: d.iconStop, marginInlineEnd: sp[3] }}>{avatar}</div>}
          <div style={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column',
            justifyContent: 'center', minHeight: d.iconStop, paddingBlock: sp[3], boxSizing: 'border-box' }}>
            <span data-m3-side-sheet-headline="" style={{ fontFamily: ts.fontFamily,
              fontSize: m.headline.size, lineHeight: m.headline.lh + 'px', fontWeight: m.headline.w,
              color: v.onSurfaceVariant, whiteSpace: 'nowrap', overflow: 'hidden',
              textOverflow: 'ellipsis' }}>{headline}</span>
            {subtitle && <span data-m3-side-sheet-subtitle="" style={{ ...ts.bodyMedium,
              color: v.onSurfaceVariant, whiteSpace: 'nowrap', overflow: 'hidden',
              textOverflow: 'ellipsis' }}>{subtitle}</span>}
          </div>
          {showClose && <M3IconButton generation="standard" icon="Close" label="Close" onClick={onClose} />}
        </div>
        {tabs && <div data-m3-side-sheet-tabs="" style={{ flexShrink: 0, minWidth: 0 }}>{tabs}</div>}
        <div data-m3-side-sheet-content="" data-m3-layout={layout} style={{ flexGrow: 1,
          display: 'flex', flexDirection: 'column', alignItems: 'stretch', minHeight: 0, overflow: 'auto' }}>
          {layout === 'slot' ? <SlotFill v={v} /> : children}
        </div>
        {showActions && <div data-m3-side-sheet-actions="" style={{ flexShrink: 0 }}>
          <M3Divider />
          <div style={{ boxSizing: 'border-box', height: m.actions.row, padding: m.actions.pad,
            display: 'flex', alignItems: 'center', gap: sp[3] }}>
            {actions || <React.Fragment>
              <M3Button variant="filled" size="sm" label={primaryLabel} onClick={onPrimary} />
              <M3Button variant="outline" size="sm" label={secondaryLabel} onClick={onSecondary} />
            </React.Fragment>}
          </div>
        </div>}
      </div>
    </aside>
  );

  if (!overlay || !modal) return panel;
  return (
    <React.Fragment>
      {/* The scrim dims; it does not announce. Dismissal runs through the drawer's own path. */}
      <span
        aria-hidden="true"
        data-m3-scrim=""
        onClick={dismissOnScrimClick && onClose ? onClose : undefined}
        style={{ position: 'fixed', inset: 0, zIndex: d.z - 1,
          backgroundColor: 'color-mix(in srgb, ' + v.scrim + ' ' + theme.m3.state.scrim * 100 + '%, transparent)',
          opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none',
          transition: reduced ? 'none'
            : 'opacity ' + motion.duration.medium2 + 'ms ' + motion.easing.emphasized }}
      />
      {panel}
    </React.Fragment>
  );
}

export default M3SideSheet;
