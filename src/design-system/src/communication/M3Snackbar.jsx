import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3FocusRing } from '../foundations/M3FocusRing.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Snackbar — the kit's Snackbar family, COMPLETE: 10 Configuration symbols + 2×4 building-block
   state symbols = 18 (53977:33576…33641).
   TARGET VERIFIED AGAINST THE .fig FIRST — the Configuration axis is NOT a cross product:
   Configuration(Text only | Text & action | Text & longer action) × Lines(1 | 2) × Close(T | F)
   would be 12, but "Text & longer action" exists ONLY at Two lines (the longer action wraps onto
   its own 48-high row) → **10**:
     Text & longer action · 2 lines · close T 33576 / F 33582
     Text & action        · 2 lines · close T 33587 / F 33592
     Text only            · 2 lines · close T 33595 / F 33598
     Text & action        · 1 line  · close T 33600 / F 33605
     Text only            · 1 line  · close T 33608 / F 33611
   Blocks: `.Building Blocks/Snackbar-action` State ×4 (33616/33619/33622/33625) and
   `.Building Blocks/Snackbar-close-affordance` State ×4 (33629/33633/33637/33641).

   ANATOMY (file-read): container 344 wide · r4 · `inverse-surface` (rgb 50,47,53 ✓) · level-3
   shadow (the kit's literal "0 4 8 3 /.15 + 0 1 3 /.3") · supporting text 14/20 w400
   `inverse-on-surface` (rgb 245,239,247 ✓), content padding 14/16. Heights pinned per config:
   one line 48 · two lines 68 · longer action 112 (content block + a 48-high action row padded 8).
   ACTION block: 40 high · r100 · padding 10/12 · label 14/20 w500. CLOSE block: 48×48 target ·
   40 r100 container · 24 `Close` glyph · `inverse-on-surface` ink.

   **DISCREPANCY #291 — the action's ink.** The standalone block's label is `inverse-primary`
   (rgb 208,188,255 ✓) and ALL THREE of its state layers derive from it
   (rgba(208,188,255, .08/.12/.12)) — yet every Configuration instance overrides the label to
   literal white. An ink whose own state layers are inverse-primary IS inverse-primary; the white
   override is a stale manual edit. RULED: `inverse-primary`, both standalone and composed.
   State-layer alphas: the kit draws hover .08 / focus .12 / pressed .12 in BOTH blocks — standing
   ruling #143/#284: the token scale (hover .08 / focus .10 / pressed .10) wins; kit values noted.
   Focused states additionally draw the M3FocusRing (#171/#224 — never colour alone).
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const SNACKBAR_MEASURED = {
  width: 344, radius: 4,
  heights: { one: 48, two: 68, longer: 112 },
  contentPad: '14px 16px', actionRowH: 48, actionRowPadX: 8,
  action: { h: 40, r: 100, padX: 12, padY: 10, fontSize: 14, line: 20, weight: 500 },
  close: { target: 48, container: 40, r: 100, icon: 24 },
  text: { size: 14, line: 20, weight: 400 }
};

export const SNACKBAR_VARIANTS = [
  { node: '53977:33576', configuration: 'text-longer-action', lines: 2, close: true },
  { node: '53977:33582', configuration: 'text-longer-action', lines: 2, close: false },
  { node: '53977:33587', configuration: 'text-action', lines: 2, close: true },
  { node: '53977:33592', configuration: 'text-action', lines: 2, close: false },
  { node: '53977:33595', configuration: 'text-only', lines: 2, close: true },
  { node: '53977:33598', configuration: 'text-only', lines: 2, close: false },
  { node: '53977:33600', configuration: 'text-action', lines: 1, close: true },
  { node: '53977:33605', configuration: 'text-action', lines: 1, close: false },
  { node: '53977:33608', configuration: 'text-only', lines: 1, close: true },
  { node: '53977:33611', configuration: 'text-only', lines: 1, close: false }
];

export const SNACKBAR_BLOCK_STATES = [
  { node: '53977:33616', block: 'action', state: 'enabled' },
  { node: '53977:33619', block: 'action', state: 'hovered' },
  { node: '53977:33622', block: 'action', state: 'focused' },
  { node: '53977:33625', block: 'action', state: 'pressed' },
  { node: '53977:33629', block: 'close', state: 'enabled' },
  { node: '53977:33633', block: 'close', state: 'hovered' },
  { node: '53977:33637', block: 'close', state: 'focused' },
  { node: '53977:33641', block: 'close', state: 'pressed' }
];

export function verifySnackbar() {
  const all = SNACKBAR_VARIANTS.map((v) => v.node).concat(SNACKBAR_BLOCK_STATES.map((v) => v.node));
  const nodes = new Set(all);
  const combos = new Set(SNACKBAR_VARIANTS.map((v) => v.configuration + ':' + v.lines + ':' + v.close));
  const ok = SNACKBAR_VARIANTS.length === 10 && SNACKBAR_BLOCK_STATES.length === 8 &&
    nodes.size === 18 && combos.size === 10 &&
    !SNACKBAR_VARIANTS.some((v) => v.configuration === 'text-longer-action' && v.lines === 1) &&
    all.every((n) => { const x = Number(n.split(':')[1]); return x >= 33576 && x <= 33641; });
  return { ok, count: 18, uniqueNodes: nodes.size, frame: '53977:33576…33641', configs: 10, blocks: 8 };
}

/* The action text button — `.Building Blocks/Snackbar-action` (#291: inverse-primary ink). */
export function M3SnackbarAction({ label = 'Action', state, disabled, onClick, node, style, ...rest }) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const m = SNACKBAR_MEASURED.action;
  const [auto, setAuto] = React.useState('enabled');
  const live = state != null ? state : auto;
  const layer = stateLayerColor(v.inversePrimary, stateOpacity(live, theme.m3.state));
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      onPointerEnter={() => state == null && setAuto('hovered')}
      onPointerLeave={() => state == null && setAuto('enabled')}
      onPointerDown={() => state == null && setAuto('pressed')}
      onPointerUp={() => state == null && setAuto('hovered')}
      onFocus={() => state == null && setAuto('focused')}
      onBlur={() => state == null && setAuto('enabled')}
      data-m3-snackbar-action={live}
      data-m3-node={node}
      style={{ position: 'relative', boxSizing: 'border-box', height: m.h, borderRadius: m.r,
        paddingInline: m.padX, paddingBlock: m.padY, border: 'none', cursor: state == null ? 'pointer' : undefined,
        background: layer === 'transparent' ? 'none' : layer,
        color: v.inversePrimary, fontFamily: theme.typography.fontFamily,
        fontSize: m.fontSize, lineHeight: m.line + 'px', fontWeight: m.weight,
        whiteSpace: 'nowrap', outline: 'none', display: 'inline-flex', alignItems: 'center', ...style }}
      {...rest}
    >
      {label}
      <M3FocusRing visible={live === 'focused'} radius={m.r} over="inverseSurface" />
    </button>
  );
}

/* The close affordance — `.Building Blocks/Snackbar-close-affordance`. */
export function M3SnackbarCloseAffordance({ state, onClick, node, style, ...rest }) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const m = SNACKBAR_MEASURED.close;
  const [auto, setAuto] = React.useState('enabled');
  const live = state != null ? state : auto;
  const layer = stateLayerColor(v.inverseOnSurface, stateOpacity(live, theme.m3.state));
  return (
    <button
      type="button"
      aria-label="Dismiss"
      onClick={onClick}
      onPointerEnter={() => state == null && setAuto('hovered')}
      onPointerLeave={() => state == null && setAuto('enabled')}
      onPointerDown={() => state == null && setAuto('pressed')}
      onPointerUp={() => state == null && setAuto('hovered')}
      onFocus={() => state == null && setAuto('focused')}
      onBlur={() => state == null && setAuto('enabled')}
      data-m3-snackbar-close={live}
      data-m3-node={node}
      style={{ boxSizing: 'border-box', width: m.target, height: m.target, padding: 0, border: 'none',
        background: 'none', cursor: state == null ? 'pointer' : undefined, outline: 'none',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, ...style }}
      {...rest}
    >
      <span data-m3-close-container="" style={{ position: 'relative', width: m.container, height: m.container,
        borderRadius: m.r, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        background: layer === 'transparent' ? 'none' : layer, color: v.inverseOnSurface }}>
        <M3Icon name="Close" size={m.icon} />
        <M3FocusRing visible={live === 'focused'} radius={m.r} over="inverseSurface" />
      </span>
    </button>
  );
}

export function M3Snackbar({
  configuration = 'text-only',
  lines = 1,
  showClose = false,
  supportingText = 'Snackbar supporting text',
  actionLabel,
  actionState,
  closeState,
  onAction,
  onClose,
  node,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const m = SNACKBAR_MEASURED;
  const hc = theme.m3.highContrast;
  const longer = configuration === 'text-longer-action';
  const hasAction = configuration !== 'text-only';
  const label = actionLabel != null ? actionLabel : longer ? 'Longer Action' : 'Action';
  const height = longer ? m.heights.longer : lines === 2 ? m.heights.two : m.heights.one;
  const text = (
    <span data-m3-snackbar-text="" style={{ flexGrow: 1, padding: m.contentPad, boxSizing: 'border-box',
      fontFamily: theme.typography.fontFamily, fontSize: m.text.size, lineHeight: m.text.line + 'px',
      fontWeight: m.text.weight, color: v.inverseOnSurface, display: 'block',
      maxHeight: lines * m.text.line + 28 }}>
      <span style={{ display: 'block', maxHeight: lines * m.text.line, overflow: 'hidden' }}>{supportingText}</span>
    </span>
  );
  const action = hasAction && <M3SnackbarAction label={label} state={actionState} onClick={onAction} />;
  const close = showClose && <M3SnackbarCloseAffordance state={closeState} onClick={onClose} />;
  return (
    <div
      role="status"
      data-m3-snackbar={configuration}
      data-m3-lines={lines}
      data-m3-close={showClose ? 'true' : 'false'}
      data-m3-node={node}
      style={{ boxSizing: 'border-box', width: m.width, height, borderRadius: m.radius,
        backgroundColor: v.inverseSurface,
        boxShadow: hc ? 'none' : theme.shadows[3],
        outline: hc ? '1px solid ' + v.outline : 'none',
        display: 'flex', flexDirection: longer ? 'column' : 'row',
        alignItems: longer ? 'stretch' : 'center',
        justifyContent: longer ? 'flex-end' : 'flex-start',
        paddingInlineEnd: longer ? 0 : m.actionRowPadX, overflow: 'hidden', ...style }}
      {...rest}
    >
      {longer ? (
        <React.Fragment>
          <div style={{ display: 'flex', alignItems: 'flex-start', flexGrow: 1 }}>{text}</div>
          <div data-m3-snackbar-action-row="" style={{ height: m.actionRowH, flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingInline: m.actionRowPadX }}>
            {action}{close}
          </div>
        </React.Fragment>
      ) : (
        <React.Fragment>{text}{action}{close}</React.Fragment>
      )}
    </div>
  );
}

export default M3Snackbar;
