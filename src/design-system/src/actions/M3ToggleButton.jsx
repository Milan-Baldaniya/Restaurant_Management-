import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { buttonLadder } from './M3Button.jsx';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3ToggleButton — Buttons leaf 2 of 10: TOGGLE BUTTONS.
   Kit sets (four generations, confirmed present in the mounted .fig under /Buttons/Buttons/):
     `ToggleButton` (filled) · `ToggleButtonTonal` · `ToggleButtonElevated` · `ToggleButtonOutline`
   Each: type(round|square) × size(xs–xl) × state(5) × selected(false|true) = **100 each, 400 total.**

   Sub-run 2a built filled + tonal (200). **Sub-run 2b adds elevated + outlined (200) — leaf 2 is now
   complete at 400/400.** `generation` is the four-value union it was always going to be; nothing
   else about the component changed between the two runs.

   Colour roles, MEASURED from the kit rather than assumed:
     filled    unselected `surface-container`       → selected `primary`
     tonal     unselected `secondary-container`     → selected `secondary`
     elevated  unselected `surface-container-low` + `primary` ink, shadow → selected `primary`
     outlined  unselected transparent + 1 dp `outline` → selected `inverse-surface`
   (`ToggleButtonElevated.jsx` line 1717/1736: surface-container-low container, primary ink, level-1
   shadow; selected bodies switch to primary/on-primary and keep the shadow. `ToggleButtonOutline.jsx`
   selected bodies are `inverse-surface` / `inverse-on-surface` — **not** primary, which is worth
   stating because it is the one generation whose selected state inverts rather than colours.)

   ⚠ **The outlined generation has no stroke anywhere in the extraction** — `grep 'solid|outline:|
   borderWidth|borderColor' ToggleButtonOutline.jsx` → nothing. Figma strokes did not survive
   extraction, so an *outlined* toggle would render as a bare label. Logged as **DISCREPANCIES #131**
   and drawn here from the `outline` role at 1 dp, which is what makes the unselected state visible
   at all.

   Shape: `shape` names the UNSELECTED corner, and SELECTION INVERTS IT (#150). Both variant groups
   contain pill and square radii precisely because selecting swaps them — an earlier reading of that
   fact concluded the opposite, that shape was independent of selection. Measured: round/unselected
   r=100 → round/selected r=12, square/unselected r=12 → square/selected r=100.

   Rulings carried from leaf 1: #44 XS/SM 48 dp · #45 MD/LG/XL content-sized · #46 one pressed radius
   per size, shared by both shapes · #47 square stops at 28 · #51/#52 canonical prop names
   (`generation` · `size` · `shape` · `state` · `selected` — no `style2`/`configuration` mix).

   Standing rule (owner): a shadow-separated surface falls back to a 1 dp hairline `outline` in high
   contrast, because shadow is not a legal HC separator — consistent with #39 and #60. `elevated` is
   the only shadow-separated generation here, and it takes the hairline in both HC schemes.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

function generations(theme) {
  const v = theme.vars.palette.m3;
  return {
    filled: {
      off: { container: v.surfaceContainer, ink: v.onSurfaceVariant },
      on: { container: v.primary, ink: v.onPrimary },
      level: 0
    },
    tonal: {
      off: { container: v.secondaryContainer, ink: v.onSecondaryContainer },
      on: { container: v.secondary, ink: v.onSecondary },
      level: 0
    },
    elevated: {
      off: { container: v.surfaceContainerLow, ink: v.primary },
      on: { container: v.primary, ink: v.onPrimary },
      /* Rest level 1, hover level 2 — the two distinct shadow strings the kit actually ships for
         this set. Disabled drops to 0. */
      level: 1
    },
    outlined: {
      off: { container: 'transparent', ink: v.onSurface, border: v.outline },
      /* Selected INVERTS rather than colouring — measured, not the primary fill you would expect. */
      on: { container: v.inverseSurface, ink: v.inverseOnSurface },
      level: 0
    }
  };
}

export function M3ToggleButton({
  generation = 'filled',
  size = 'md',
  shape = 'round',
  state = 'enabled',
  selected = false,
  label = 'Save',
  showIcon = false,
  icon = 'Stars',
  selectedIcon = 'StarsFilled',
  showFocusIndicator = true,
  morph = true,
  onChange,
  style,
  children,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, sh = theme.m3.shape, st = theme.m3.state;
  const v = theme.vars.palette.m3;
  const step = buttonLadder(theme)[size] || buttonLadder(theme).md;
  const gen = generations(theme)[generation] || generations(theme).filled;
  const role = selected ? gen.on : gen.off;

  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  const disabled = state === 'disabled';
  const live = state !== 'enabled' ? state
    : pressed ? 'pressed' : focused ? 'focused' : hovered ? 'hovered' : 'enabled';

  /* #150 — SELECTION INVERTS THE RESTING SHAPE. `shape` names the UNSELECTED corner: a "round"
     toggle is a pill when off and the square step when on; a "square" toggle is the reverse.
     Measured across all four kit sets — round/unselected r=100 vs round/selected r=12, and the
     mirror for square. This is load-bearing, not decorative: in the disabled state both fills
     collapse to the same neutral, and in the `standard` generation there is no fill in ANY state,
     so the corner is the only cue left. An earlier version pinned the corner to `shape` alone,
     which made those pairs indistinguishable. */
  const restingIsSquare = selected ? shape !== 'square' : shape === 'square';
  const resting = restingIsSquare ? step.square : sh.full;
  const radius = live === 'pressed' && morph ? step.pressed : resting;

  const hc = !!theme.m3.highContrast;
  const ink = disabled ? stateLayerColor(v.onSurface, st.disabledContent) : role.ink;
  const container = disabled
    ? (role.container === 'transparent' ? 'transparent' : stateLayerColor(v.onSurface, st.disabledContainer))
    : role.container;
  const layer = stateLayerColor(role.ink, disabled ? 0 : stateOpacity(live, st));

  /* #131 — the unselected outline the extraction lost. Selection replaces it with a fill, so the
     stroke belongs to the unselected role only. */
  const stroke = disabled
    ? (role.border ? stateLayerColor(v.onSurface, st.disabledContainer) : null)
    : role.border;
  /* Elevated raises on hover; disabled flattens. In HC the theme zeroes every shadow, so the
     standing hairline rule supplies the separator instead. */
  const level = disabled ? 0 : (gen.level && (live === 'hovered' ? gen.level + 1 : gen.level));
  const hcHairline = gen.level && hc && !disabled;

  return (
    <button
      type="button"
      role="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={() => onChange && onChange(!selected)}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setFocused(true); }}
      onBlur={() => setFocused(false)}
      data-m3-toggle={generation}
      data-m3-size={size}
      data-m3-shape={shape}
      data-m3-state={state}
      data-m3-selected={String(selected)}
      style={{
        appearance: 'none',
        margin: 0,
        boxSizing: 'border-box',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: sp[2],
        height: step.height || undefined,
        paddingBlock: step.padBlock,
        paddingInline: step.padInline,
        borderRadius: radius,
        backgroundColor: container,
        backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
        color: ink,
        border: stroke ? sp[1] / 4 + 'px solid ' + stroke : 'none',
        boxShadow: level ? theme.shadows[level] : 'none',
        outline: hcHairline ? sp[1] / 4 + 'px solid ' + v.outline : 'none',
        outlineOffset: 0,
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: spatialTransition(theme, 'border-radius', 'fast') + ', ' + effectsTransition(theme, 'background-color'),
        ...(live === 'focused' && showFocusIndicator ? {
          outline: sp[3] / 4 + 'px solid ' + v.secondary,
          outlineOffset: sp[1] / 2
        } : null),
        ...style
      }}
      {...rest}
    >
      {showIcon && (
        <span style={{ width: sp[10], height: sp[10], display: 'grid', placeItems: 'center', flexShrink: 0 }}>
          {/* The kit ships a separate selected glyph — the icon's fill axis is the non-colour
              selection cue, so selection never rests on colour alone. */}
          <M3Icon name={selected ? selectedIcon : icon} size={sp[6]} />
        </span>
      )}
      <span style={{ ...step.type, whiteSpace: 'nowrap' }}>{children || label}</span>
    </button>
  );
}

export default M3ToggleButton;
