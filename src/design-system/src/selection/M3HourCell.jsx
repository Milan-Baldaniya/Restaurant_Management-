import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3HourCell — Date & time pickers, building block 2 of 9: the dial's hour (and minute) cell.
   Kit set: nodes 52949:28087…28109, `Selected` × `State`.

   TARGET VERIFIED AGAINST THE .fig FIRST: **6** — Selected false/true × enabled/hovered/focused.
   There is no pressed and no disabled body in the set. Confirms the seed's |6|.

   Do not confuse this set with the visually similar one at 51954:189xx: that one labels its text node
   "Year", measures 88 × 52 / 72 × 36 at 16/24 with no tracking, and ships 9 bodies. This one labels
   it "Hour", measures 48 × 48 full-bleed at 16/24/0.5, and ships 6 (#172).

   GEOMETRY (measured, exact): outer 48 × 48 · container full-bleed 48, radius 100 · label 16 / 24,
   tracking 0.5, weight 400. The 48 dp target is NATIVE, as with the calendar cell.

   THE SELECTED CELL CARRIES THE DIAL HAND. `.Building Blocks/hour-line` is a slot (`propSlot` in the
   file), absolutely positioned 48 × 48, tinted with the selected ink. It is CONTENT, not an axis —
   its 24 angles are their own building block, built in a later run. `hourLine` takes that element.

   FOUR DEPARTURES FROM THE FILE, each logged:
   #169  Typeface. This block specifies Roboto while the calendar cell specifies Google Sans Text —
         two families inside one picker. Both resolve through the theme's plain typeface so the picker
         reads as one component; the file's split is recorded, not reproduced.
   #170  The selected cell's focus layer is `rgb(33,0,93)` — on-primary-container — at 12% OVER a
         primary container, i.e. a dark wash on a dark fill. Every other component in this library
         layers the container's own ink. Uses `on-primary` at the focus token's 10%; file recorded.
   #171  No focus indicator anywhere in the set: focus is a 12% state layer and nothing else. A wash
         that subtle is not a focus indicator, so this adds the library's ring. Same call as the
         checkbox and the calendar cell, which the file does draw.
   #165  (already ruled) focus layer 10% from the token, not the file's 12%.

   SELECTION SURVIVES HIGH CONTRAST (#147): selected is a filled pill, unselected has no fill at all.
   Presence-of-fill is not a colour difference, so it cannot collapse the way two neutral inks can —
   and `aria-selected` carries it in the accessibility tree regardless.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const HOUR_MEASURED = {
  /* The file's tracking on the hour label. bodyLarge's own is 0.5, so this matches the token — kept
     named because the calendar cell's 0.1 did NOT, and the pair is the evidence for #169. */
  hourTracking: '0.5px'
};

/* The 6 the file ships. No pressed, no disabled. */
export const HOUR_CELL_VARIANTS = [
  [false, 'enabled'], [false, 'hovered'], [false, 'focused'],
  [true, 'enabled'], [true, 'hovered'], [true, 'focused']
];

export function M3HourCell({
  selected = false,
  state = 'enabled',
  value = '00',
  /** Spoken name — "3 o'clock", "15 minutes". A bare "03" is meaningless read out of a dial. */
  label,
  hourLine = null,
  tabbable = false,
  onSelect,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, st = theme.m3.state, v = theme.vars.palette.m3;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);

  const live = state !== 'enabled' ? state : pressed ? 'pressed' : hovered ? 'hovered' : 'enabled';
  const ink = selected ? v.onPrimary : v.onSurface;
  const layer = stateLayerColor(ink, stateOpacity(live, st));

  return (
    <div
      role="option"
      aria-selected={selected}
      aria-label={label || String(value)}
      tabIndex={tabbable ? 0 : -1}
      data-m3-hour={selected ? 'selected' : 'unselected'}
      data-m3-selected={String(selected)}
      data-m3-state={state}
      onClick={onSelect}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      style={{
        position: 'relative',
        width: sp[12],
        height: sp[12],
        flexShrink: 0,
        boxSizing: 'border-box',
        display: 'grid',
        placeItems: 'center',
        borderRadius: theme.m3.shape.full,
        backgroundColor: selected ? v.primary : 'transparent',
        backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
        color: ink,
        cursor: 'pointer',
        userSelect: 'none',
        transition: effectsTransition(theme, 'background-color'),
        outline: 'none',
        ...style
      }}
      {...rest}
    >
      {/* The dial hand, behind the label — the file's absolutely-positioned 48 × 48 slot. */}
      {selected && hourLine && (
        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, color: ink, pointerEvents: 'none' }}>
          {hourLine}
        </span>
      )}
      <span style={{ ...theme.typography.bodyLarge, letterSpacing: HOUR_MEASURED.hourTracking, position: 'relative' }}>
        {value}
      </span>
      {/* #171 — the file gives focus no indicator at all; the shipped component always draws one.
          This container is FULL-BLEED, so unlike the calendar cell (whose 44 dp indicator sits on the
          surface around a 40 dp pill) the ring is painted on the control's own fill. Its colour
          therefore follows that fill: on-primary over a selected pill, secondary over bare surface.
          A fixed `secondary` cleared 3:1 against the surface and 1.3:1 against the primary fill —
          caught by check F2, not by eye. */}
      {live === 'focused' && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: theme.m3.shape.full,
            border: sp[1] / 2 + 'px solid ' + (selected ? v.onPrimary : v.secondary),
            pointerEvents: 'none'
          }}
        />
      )}
    </div>
  );
}

export default M3HourCell;
