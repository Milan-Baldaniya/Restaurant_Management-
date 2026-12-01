import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3YearCell — Date & time pickers, building block 3 of 9: the year picker's cell.
   Kit set: nodes 51954:18919…18953, `Selected` × `State`.

   TARGET VERIFIED AGAINST THE .fig FIRST: **9**
     Selected=False  enabled · hovered · focused · pressed · disabled   5
     Selected=True   enabled · hovered · focused · pressed             4   a chosen year cannot be disabled
   Confirms the seed's |9|. This is the set separated from the Hour cell in #172 — identical variant
   NAMES, different component: the text node here is "Year", the frame is 88 × 52, and there are 9
   bodies rather than 6.

   GEOMETRY (measured, exact): outer 88 × 52 · container 72 × 36 · radius 100 once anything paints ·
   label 16 / 24, weight 400 unselected / **500 selected**, no tracking · focus indicator 76 × 40 at
   inset 6, radius full. Target 88 × 52 clears 48 dp on both axes without help.

   THE SELECTED LABEL CHANGES WEIGHT — 400 → 500 (#173). That is a second, non-colour selection cue
   on top of the fill, and it is the file's own idea; it survives high contrast and forced colours, so
   it is transcribed rather than normalised away.

   THIS SET CONTRADICTS THE HOUR SET, AND IT IS THE ONE THAT IS RIGHT (#174): its selected hover layer
   is `rgba(255,255,255,0.08)` — on-primary over a primary fill. The hour set uses on-primary-container
   at 12% for the same situation (#170), a dark wash on a dark fill. Two adjacent sets in one file,
   and the correct treatment is the one used here.

   Departures, each logged: #164 disabled uses a blanket opacity on the layer wrapper (38% goes on the
   ink instead) · #165 the file's focus layer is 12%, the token is 10%.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* The four dimensions of this block that have NO token behind them. The spacing scale runs
   1–8, 10, 12, 14, 16, 20, 24 (×4 dp), so 88, 72, 52 and 36 are all off-scale — and reaching for a
   `spacing[13]` that does not exist silently yields `undefined`, which collapses the cell to its
   content height. That is exactly what happened on the first render: 88 × 24 instead of 88 × 52,
   caught by checks G1/G2/G4 rather than by eye. Named here so the literal sweep has one place to look. */
export const YEAR_MEASURED = {
  outerWidth: 88,
  outerHeight: 52,
  containerWidth: 72,
  containerHeight: 36,
  focusInset: 6       // the file's 76 × 40 indicator inside the 88 × 52 frame
};

/* The 9 the file ships. No disabled when selected. */
export const YEAR_CELL_VARIANTS = [
  [false, 'enabled'], [false, 'hovered'], [false, 'focused'], [false, 'pressed'], [false, 'disabled'],
  [true, 'enabled'], [true, 'hovered'], [true, 'focused'], [true, 'pressed']
];

export function M3YearCell({
  selected = false,
  state = 'enabled',
  year = '2025',
  label,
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
  const ink = selected ? v.onPrimary : v.onSurfaceVariant;
  const layer = stateLayerColor(ink, disabled ? 0 : stateOpacity(live, st));

  return (
    <div
      role="option"
      aria-selected={selected}
      aria-label={label || String(year)}
      aria-disabled={disabled ? 'true' : undefined}
      tabIndex={tabbable && !disabled ? 0 : -1}
      data-m3-year={selected ? 'selected' : 'unselected'}
      data-m3-selected={String(selected)}
      data-m3-state={state}
      onClick={disabled ? undefined : onSelect}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      style={{
        position: 'relative',
        width: YEAR_MEASURED.outerWidth,
        height: YEAR_MEASURED.outerHeight,
        flexShrink: 0,
        boxSizing: 'border-box',
        display: 'grid',
        placeItems: 'center',
        cursor: disabled ? 'not-allowed' : 'pointer',
        userSelect: 'none',
        ...style
      }}
      {...rest}
    >
      <span
        style={{
          width: YEAR_MEASURED.containerWidth,
          height: YEAR_MEASURED.containerHeight,
          boxSizing: 'border-box',
          display: 'grid',
          placeItems: 'center',
          borderRadius: theme.m3.shape.full,
          backgroundColor: selected ? v.primary : 'transparent',
          backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
          /* #164 — 38% on the ink, never a blanket opacity on the wrapper. */
          color: disabled ? stateLayerColor(v.onSurface, st.disabledContent) : ink,
          transition: effectsTransition(theme, 'background-color')
        }}
      >
        <span style={{
          ...theme.typography.bodyLarge,
          /* #173 — the file's second, non-colour selection cue. */
          fontWeight: selected ? theme.typography.fontWeightMedium : theme.typography.fontWeightRegular,
          letterSpacing: 'normal'
        }}>
          {year}
        </span>
      </span>
      {/* The file's own indicator: 76 × 40 inset 6, so it lands on the SURFACE around the 72 dp
          container rather than on the fill — which is why a single `secondary` clears 3:1 here and
          did not on the full-bleed hour cell. */}
      {live === 'focused' && !disabled && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: YEAR_MEASURED.focusInset,
            borderRadius: theme.m3.shape.full,
            border: sp[1] / 2 + 'px solid ' + v.secondary,
            pointerEvents: 'none'
          }}
        />
      )}
    </div>
  );
}

export default M3YearCell;
