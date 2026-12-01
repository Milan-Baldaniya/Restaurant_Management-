import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3MenuButton — Date & time pickers, building block 4 of 9: the month/year dropdown in the picker
   header. Kit set `.Building Blocks/Menu button`, nodes 51954:18958…18974.

   TARGET VERIFIED AGAINST THE .fig FIRST: **5** — State = enabled · hovered · focused · pressed ·
   disabled, and no other axis. Confirms /METADATA.md's "State: 5" and the seed's |5|.

   GEOMETRY (measured, exact): frame 73 × 40 (73 is the label's own width — the control is
   content-sized, so it is NOT pinned) · state layer full-bleed, radius 100 · padding 10 / 4 / 10 / 8 ·
   gap 8 · label 14 / 20 weight 500 · arrow 18 × 18.

   THREE DEPARTURES, each logged:
   #176  The arrow's fill is baked `rgb(255,255,255)` — a white glyph on a light surface, invisible.
         Every one of the 5 bodies carries it. Rendered in the label's ink instead, which is what the
         design plainly intends; the extraction preserved a value that cannot have been seen.
   #177  40 dp tall fails the 48 dp target. Same class as #67 (checkbox) and #68 (chips): the visual
         stays 40, and a transparent 48 dp target box wraps it. The label row is not a target here —
         this control IS the label — so the box is the only way to reach 48.
   #164  Disabled is a blanket `opacity: 0.38` on the layer wrapper. The 38% lands on the ink, so the
         focus ring and the arrow are not dimmed along with the text.

   The hover layer is `rgba(68,71,70,0.08)` in the file — #444746, which is neither on-surface nor
   on-surface-variant but a neutral-variant tone in between. The layer is composed from the ink role
   (on-surface-variant) so it tracks the label it belongs to; the file's value is recorded here.

   SEMANTICS: this opens a menu, so it is a button with `aria-haspopup="menu"` and a live
   `aria-expanded` — the arrow is decoration and the state is announced, not implied by the glyph.

   THE ARROW IS THE KIT'S, NOT MINE. It renders through `M3Icon name="ArrowDropDown"`, which resolves
   the verbatim path from the extracted 412-glyph map. A page must therefore load
   `m3-icon-paths.full.js` (or call `registerM3Icons`) — see #178 for why that is load-bearing rather
   than incidental.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const MENU_BUTTON_MEASURED = {
  height: 40,       // the file's state-layer height; off the spacing scale
  arrow: 18,        // the arrow glyph, also off-scale (M3's icon sizes are 20/24/40/48)
  padInlineEnd: 4,  // the file's asymmetric padding: 8 before the label, 4 after the arrow
  target: 48        // #177 — the transparent target box around the 40 dp visual
};

export const MENU_BUTTON_VARIANTS = ['enabled', 'hovered', 'focused', 'pressed', 'disabled'];

export function M3MenuButton({
  label = 'Label',
  state = 'enabled',
  expanded = false,
  controls,
  onToggle,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, st = theme.m3.state, v = theme.vars.palette.m3;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);

  const disabled = state === 'disabled';
  const live = state !== 'enabled' ? state : pressed ? 'pressed' : hovered ? 'hovered' : 'enabled';
  const ink = disabled ? stateLayerColor(v.onSurface, st.disabledContent) : v.onSurfaceVariant;
  const layer = stateLayerColor(v.onSurfaceVariant, disabled ? 0 : stateOpacity(live, st));

  return (
    /* #177 — the 48 dp target box. Transparent, centred on the 40 dp visual, and it is the element
       that receives the pointer, so the reachable area really is 48 and not just measured as 48. */
    <span
      data-m3-menu-target=""
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: MENU_BUTTON_MEASURED.target,
        height: MENU_BUTTON_MEASURED.target,
        ...style
      }}
    >
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={expanded}
        aria-controls={controls}
        data-m3-menu-button={state}
        data-m3-state={state}
        onClick={onToggle}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => { setHovered(false); setPressed(false); }}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        style={{
          appearance: 'none',
          border: 'none',
          margin: 0,
          position: 'relative',
          boxSizing: 'border-box',
          height: MENU_BUTTON_MEASURED.height,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: sp[2],
          paddingBlock: 0,
          paddingInlineStart: sp[2],
          paddingInlineEnd: MENU_BUTTON_MEASURED.padInlineEnd,
          borderRadius: theme.m3.shape.full,
          backgroundColor: 'transparent',
          backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
          color: ink,
          cursor: disabled ? 'not-allowed' : 'pointer',
          transition: effectsTransition(theme, 'background-color'),
          outline: 'none'
        }}
        {...rest}
      >
        <span style={{ ...theme.typography.labelLarge, fontWeight: theme.typography.fontWeightMedium, whiteSpace: 'nowrap' }}>
          {label}
        </span>
        {/* #176 — inherits `color`, so it is visible. The file bakes white here.
            The glyph is the kit's own `ArrowDropDown`, resolved through M3Icon from the extracted map;
            it is NOT drawn here. First cut hand-authored an equivalent triangle and commented it as
            "the kit's geometry" — a redrawn mark shipped as if extracted, which #178 records. */}
        <span style={{ display: 'grid', placeItems: 'center', transform: expanded ? 'rotate(180deg)' : 'none' }}>
          <M3Icon name="ArrowDropDown" size={MENU_BUTTON_MEASURED.arrow} />
        </span>
        {live === 'focused' && !disabled && (
          <span
            aria-hidden="true"
            data-m3-focus-ring=""
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: theme.m3.shape.full,
              border: sp[1] / 2 + 'px solid ' + v.secondary,
              pointerEvents: 'none'
            }}
          />
        )}
      </button>
    </span>
  );
}

export default M3MenuButton;
