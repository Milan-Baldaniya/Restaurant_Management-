import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3PeriodSelector — Date & time pickers, building block 5 of 9: the AM/PM selector.
   Two kit sets, and they are ONE component with an orientation:
     vertical    52949:28133…28170 — 52 × 80,  halves 52 × 40, stacked
     horizontal  52949:28176…      — 216 × 38, halves 108 × 38, side by side

   TARGET VERIFIED AGAINST THE .fig FIRST: **12** — 6 per orientation.
   AM/PM = False | True × State = enabled · hovered · focused. **No pressed and no disabled body
   exists in either set.** Confirms the seed's Period Selector |6| + Period Selector-Horizontal |6|.

   GEOMETRY (measured, exact)
     container  radius 8 · fill surface-container-high · inset 1 dp ring in `outline`
     halves     each bordered 1 dp on all four sides; the shared edge therefore reads as a divider
     selected   fill tertiary-container, ink on-tertiary-container
     unselected ink on-surface-variant, no fill
     label      Roboto 16 / 24, tracking 0.15, weight 500  →  titleMedium at medium weight
     vertical   52 × 80, halves 40 tall   ·   horizontal 216 × 38, halves 108 × 38

   THE SELECTED HALF USES TERTIARY, NOT PRIMARY. #FFD8E4 / #633B48 are the tertiary-container pair —
   unusual for a selection cue in this kit, and deliberate: it keeps the AM/PM choice visually distinct
   from the dial's primary-filled hour. Transcribed as tokens, so it re-themes (the same pair that
   shipped baked in the FAB, #49).

   #179 — NEITHER ORIENTATION REACHES 48 dp, AND IT CANNOT BE PATCHED SILENTLY. Vertical halves are
   40 dp and horizontal halves 38 dp. Growing them inside the file's frame would make two 48 dp targets
   OVERLAP inside 80 dp, which is worse than a small target — so this exposes `touchTarget`:
     false (default)  the file's geometry exactly. The audit reports the 40/38 dp half as an HONEST
                      FAIL with its reason, exactly as #53 does for segmented-button density.
     true             halves grow to 48 dp (96 dp tall vertical, 48 dp tall horizontal) and the check
                      passes. This is the correct default for touch surfaces.
   The one thing not done is quietly shipping 40 dp while a badge says 48.

   SEMANTICS: a two-option, one-choice control, so `role="radiogroup"` with two `role="radio"` halves —
   `aria-checked` on both, ONE tab stop, arrows move the selection. A toggle-button pair would announce
   two independent pressed states, which is not what this is.

   HIGH CONTRAST (#147): selection is carried by presence-of-fill AND the shared 1 dp border, not by hue
   alone, so it survives a scheme that flattens tertiary toward the neutral ends.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const PERIOD_MEASURED = {
  vertical:   { width: 52,  height: 80,  half: 40 },
  horizontal: { width: 216, height: 38,  half: 38, halfWidth: 108 },
  ring: 1,          // the container's inset ring and each half's border, in dp
  touchHalf: 48,    // #179 — the half size when `touchTarget` is on
  tracking: '0.15px'
};

export const PERIOD_SELECTOR_VARIANTS = [
  ['vertical', false, 'enabled'], ['vertical', false, 'hovered'], ['vertical', false, 'focused'],
  ['vertical', true, 'enabled'], ['vertical', true, 'hovered'], ['vertical', true, 'focused'],
  ['horizontal', false, 'enabled'], ['horizontal', false, 'hovered'], ['horizontal', false, 'focused'],
  ['horizontal', true, 'enabled'], ['horizontal', true, 'hovered'], ['horizontal', true, 'focused']
];

function Half({ period, selected, state, orientation, touchTarget, halfHeight, tabbable, onSelect, label }) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, st = theme.m3.state, v = theme.vars.palette.m3;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const live = state !== 'enabled' ? state : pressed ? 'pressed' : hovered ? 'hovered' : 'enabled';
  const m = PERIOD_MEASURED[orientation];
  const ink = selected ? v.onTertiaryContainer : v.onSurfaceVariant;
  const layer = stateLayerColor(ink, stateOpacity(live, st));
  const halfSize = touchTarget ? PERIOD_MEASURED.touchHalf : (halfHeight == null ? m.half : halfHeight);

  return (
    <div
      role="radio"
      aria-checked={selected}
      aria-label={label}
      tabIndex={tabbable ? 0 : -1}
      data-m3-period={period}
      data-m3-selected={String(selected)}
      data-m3-state={state}
      data-m3-orientation={orientation}
      onClick={onSelect}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      style={{
        position: 'relative',
        boxSizing: 'border-box',
        flexGrow: 1,
        display: 'grid',
        placeItems: 'center',
        /* Horizontal halves keep the file's 108 dp width and grow in HEIGHT for touch; the first cut
           grew the width to 48 (narrower than the file's 108) and left the height at content size, so
           a "48 dp target" measured 108 × 26. Caught by T1, not by eye. */
        minHeight: orientation === 'vertical' ? halfSize : (touchTarget ? PERIOD_MEASURED.touchHalf : m.half),
        minWidth: orientation === 'horizontal' ? m.halfWidth : undefined,
        border: PERIOD_MEASURED.ring + 'px solid ' + v.outline,
        backgroundColor: selected ? v.tertiaryContainer : 'transparent',
        backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
        color: ink,
        cursor: 'pointer',
        userSelect: 'none',
        transition: effectsTransition(theme, 'background-color'),
        outline: 'none'
      }}
    >
      <span style={{ ...theme.typography.titleMedium, fontWeight: theme.typography.fontWeightMedium, letterSpacing: PERIOD_MEASURED.tracking }}>
        {period}
      </span>
      {/* Marked, because each half also carries a 1 dp divider border at rest: without the marker the
          focus check cannot tell the two apart and reports a ring on every enabled half. */}
      {live === 'focused' && (
        <span
          aria-hidden="true"
          data-m3-focus-ring=""
          style={{
            position: 'absolute',
            inset: 0,
            /* The ring is painted ON the half, so its colour follows what that half is filled with:
               on-tertiary-container over a selected half, secondary over an unselected one. A fixed
               `secondary` measured 1.61:1 against the tertiary fill in light high contrast — the same
               defect F2 caught on the full-bleed hour cell, in a scheme where it is far worse. */
            border: sp[1] / 2 + 'px solid ' + (selected ? v.onTertiaryContainer : v.secondary),
            pointerEvents: 'none'
          }}
        />
      )}
    </div>
  );
}

export function M3PeriodSelector({
  orientation = 'vertical',
  pm = false,
  state = 'enabled',
  touchTarget = false,
  /* #206 — the INPUT time picker's period selector is 52 × 72 in the file, not the dial's 52 × 80.
     Squeezing an 80-tall component into a 72-tall box clipped it (caught by the no-scroll check).
     The half height is therefore a prop, defaulting to the measured 40 / 38. */
  halfHeight,
  label = 'AM or PM',
  onChange,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const m = PERIOD_MEASURED[orientation];
  const [selected, setSelected] = React.useState(pm ? 'PM' : 'AM');
  React.useEffect(() => { setSelected(pm ? 'PM' : 'AM'); }, [pm]);

  const choose = (next) => { setSelected(next); if (onChange) onChange(next); };
  const onKeyDown = (e) => {
    if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].indexOf(e.key) < 0) return;
    e.preventDefault();
    choose(selected === 'AM' ? 'PM' : 'AM');
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      data-m3-period-group={orientation}
      onKeyDown={onKeyDown}
      style={{
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: orientation === 'vertical' ? 'column' : 'row',
        width: touchTarget && orientation === 'horizontal' ? undefined : m.width,
        minWidth: orientation === 'horizontal' ? m.width : undefined,
        height: touchTarget ? undefined : (halfHeight == null ? m.height : halfHeight * 2),
        overflow: 'hidden',
        borderRadius: theme.m3.shape.small,
        backgroundColor: v.surfaceContainerHigh,
        color: v.onSurfaceVariant,
        ...style
      }}
      {...rest}
    >
      {['AM', 'PM'].map((period) => (
        <Half
          key={period}
          period={period}
          label={period === 'AM' ? 'AM, before noon' : 'PM, after noon'}
          selected={selected === period}
          state={state}
          orientation={orientation}
          touchTarget={touchTarget}
          halfHeight={halfHeight}
          tabbable={selected === period}
          onSelect={() => choose(period)}
        />
      ))}
    </div>
  );
}

export default M3PeriodSelector;
