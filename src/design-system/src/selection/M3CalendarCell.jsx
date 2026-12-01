import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3CalendarCell — Date & time pickers, building block 1 of 9.
   Kit set: `.Building Blocks/Local M3 calendar cell`, node 51954:18822…18913.

   TARGET VERIFIED AGAINST THE .fig: **22**, not 30 and not 36.
   /METADATA.md declares "Type: 6, State: 6" — a reader would compute 36 — and the set does not
   contain 36 nodes. Enumerating the component directories gives exactly 22, and the absences are
   meaningful rather than missing work:

     Type                | enabled hovered focused pressed disabled |  n
     Default             |    ·       ·       ·       ·       ·     |  5
     Today               |    ·       ·       ·       ·       ·     |  5
     Selected            |    ·       ·       ·       ·       —     |  4   a chosen date cannot be disabled
     Selected (Middle)   |    ·       ·       ·       ·       —     |  4   ditto — it is inside the range
     Prev/Next           |    ·       ·       ·       —       —     |  3   navigates, never "pressed-selected"
     Null                |    ·       —       —       —       —     |  1   a padding cell has no states
                                                                      = 22

   `CALENDAR_CELL_VARIANTS` below is that table as data, so the proof board mounts the 22 the file
   ships instead of a 30-cell cross-product that would count nodes the design does not have.

   GEOMETRY (measured, exact): outer cell 48 × 48 · inner container 40 × 40 · radius 100 (full) ·
   date text 12 / 16, tracking 0.1, weight 400 · focus indicator 44 × 44 inset 2, radius full.
   The 48 dp target is NATIVE here — unlike chips (#68) and checkbox (#67) this block needs no
   padded target box, because the file already draws the cell at 48 and insets the pill to 40.

   THREE DELIBERATE DEPARTURES FROM THE FILE, each logged:
   #163  Prev/Next ink. The file renders it at `opacity: 0.38` over on-surface — that is the DISABLED
         content opacity on a control that is enabled and clickable (it navigates to the adjacent
         month). 38% on-surface fails contrast at 12 px. This uses `on-surface-variant` at full
         opacity: still visibly recessed from a current-month date, but legible and never confusable
         with a disabled cell. Same class as #147 (a state that must not be colour-only).
   #164  Disabled. The file puts `opacity: 0.38` on the whole 48 dp wrapper. Blanket opacity is the
         #66 pattern this build rejects: it dims the focus ring and the range band along with the
         ink. Here the 38% lands on the ink only, via `theme.m3.state.disabledContent`.
   #165  Focus state layer. The file paints 12%; the theme's focus token is 10%. Same call as the
         card ruling — the token wins so every component's focus reads identically, and the file's
         number is recorded rather than silently dropped.

   TODAY vs SELECTED ARE DISTINGUISHED BY GEOMETRY, NOT COLOUR (#101, #147): today is a 1 dp ring
   with primary ink, selected is a filled pill with on-primary ink. They stay distinct in
   high-contrast and under forced-colors, and they differ in the accessibility tree too —
   `aria-current="date"` vs `aria-selected="true"`.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* Values with no token behind them, named once each. */
export const CALENDAR_MEASURED = {
  dateTracking: '0.1px',  // the file's tracking on the date label; labelMedium's own is 0.5
  todayRing: 1,           // the today ring, in dp — tokens.css defines no border-width token
  focusInset: 2           // focus indicator inset: 44 × 44 inside the 48 dp cell
};

/* The 22 the file ships, in file order. Not a cross-product. */
export const CALENDAR_CELL_VARIANTS = [
  ['default', 'enabled'], ['default', 'hovered'], ['default', 'focused'], ['default', 'pressed'], ['default', 'disabled'],
  ['today', 'enabled'], ['today', 'hovered'], ['today', 'focused'], ['today', 'pressed'], ['today', 'disabled'],
  ['selected', 'enabled'], ['selected', 'hovered'], ['selected', 'focused'], ['selected', 'pressed'],
  ['selected-middle', 'enabled'], ['selected-middle', 'hovered'], ['selected-middle', 'focused'], ['selected-middle', 'pressed'],
  ['prev-next', 'enabled'], ['prev-next', 'hovered'], ['prev-next', 'focused'],
  ['null', 'enabled']
];

function roles(theme, type) {
  const v = theme.vars.palette.m3;
  switch (type) {
    case 'today':           return { container: 'transparent', ink: v.primary, ring: v.primary };
    case 'selected':        return { container: v.primary, ink: v.onPrimary, ring: null };
    case 'selected-middle': return { container: 'transparent', ink: v.onSecondaryContainer, ring: null };
    case 'prev-next':       return { container: 'transparent', ink: v.onSurfaceVariant, ring: null };
    default:                return { container: 'transparent', ink: v.onSurface, ring: null };
  }
}

export function M3CalendarCell({
  type = 'default',
  state = 'enabled',
  date = '00',
  /* The accessible name. A bare "15" is unusable read out of a grid — the month and year belong in
     the name, exactly as an input chip's remove button must name its value. */
  label,
  range = 'none',
  tabbable = false,
  onSelect,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, st = theme.m3.state, v = theme.vars.palette.m3;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);

  const disabled = state === 'disabled';
  const live = state !== 'enabled' ? state : pressed ? 'pressed' : hovered ? 'hovered' : 'enabled';
  const role = roles(theme, type);
  const selected = type === 'selected' || type === 'selected-middle';
  const isToday = type === 'today';

  /* The range band. The file extends two 38.4 × 40 blocks past the cell edges at ±13.8 to fake a
     continuous strip; those offsets only line up at the file's exact frame width. Reconstructed
     here as a full-bleed 40 dp band with the correct end caps, which composes at any column width. */
  const band = range !== 'none' && (
    <span
      aria-hidden="true"
      style={{
        position: 'absolute',
        top: (sp[12] - sp[10]) / 2,
        height: sp[10],
        left: range === 'start' ? '50%' : 0,
        right: range === 'end' ? '50%' : 0,
        backgroundColor: v.secondaryContainer,
        borderStartStartRadius: range === 'start' ? theme.m3.shape.full : 0,
        borderEndStartRadius: range === 'start' ? theme.m3.shape.full : 0,
        borderStartEndRadius: range === 'end' ? theme.m3.shape.full : 0,
        borderEndEndRadius: range === 'end' ? theme.m3.shape.full : 0
      }}
    />
  );

  /* A padding cell: present so the row keeps seven columns, but it names nothing and takes no focus. */
  if (type === 'null') {
    return (
      <div
        role="gridcell"
        data-m3-filler=""
        data-m3-state={state}
        style={{ width: sp[12], height: sp[12], flexShrink: 0, ...style }}
        {...rest}
      />
    );
  }

  const layerOpacity = disabled ? 0 : stateOpacity(live, st);

  return (
    <div
      role="gridcell"
      aria-selected={selected}
      data-m3-cell={type}
      data-m3-state={state}
      data-m3-selected={String(selected)}
      style={{
        position: 'relative',
        width: sp[12],
        height: sp[12],
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        ...style
      }}
      {...rest}
    >
      {band}
      <button
        type="button"
        tabIndex={tabbable && !disabled ? 0 : -1}
        disabled={disabled}
        aria-label={label || String(date)}
        aria-current={isToday ? 'date' : undefined}
        onClick={onSelect}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => { setHovered(false); setPressed(false); }}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        style={{
          appearance: 'none',
          position: 'relative',
          margin: 0,
          padding: 0,
          width: sp[10],
          height: sp[10],
          boxSizing: 'border-box',
          display: 'grid',
          placeItems: 'center',
          borderRadius: theme.m3.shape.full,
          backgroundColor: role.container,
          backgroundImage: 'linear-gradient(' +
            stateLayerColor(role.ink, layerOpacity) + ', ' + stateLayerColor(role.ink, layerOpacity) + ')',
          /* #101 — today's ring is geometry, so it survives high contrast and forced colours. */
          border: role.ring ? CALENDAR_MEASURED.todayRing + 'px solid ' + role.ring : 'none',
          color: disabled ? stateLayerColor(v.onSurface, st.disabledContent) : role.ink,
          cursor: disabled ? 'not-allowed' : 'pointer',
          transition: effectsTransition(theme, 'background-color'),
          outline: 'none'
        }}
      >
        <span style={{ ...theme.typography.labelMedium, letterSpacing: CALENDAR_MEASURED.dateTracking }}>
          {date}
        </span>
      </button>
      {/* The file's own focus treatment: a 44 × 44 indicator inset 2, not a browser outline. */}
      {live === 'focused' && !disabled && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: CALENDAR_MEASURED.focusInset,
            borderRadius: theme.m3.shape.full,
            border: sp[1] / 2 + 'px solid ' + v.secondary,
            pointerEvents: 'none'
          }}
        />
      )}
    </div>
  );
}

export default M3CalendarCell;
