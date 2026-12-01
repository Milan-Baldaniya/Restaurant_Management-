import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { ICON_BUTTON_LADDER } from './M3IconButton.jsx';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3IconButtonToggle — Buttons leaf 4 of 10: ICON BUTTON, TOGGLABLE.
   Kit sets: `IconButtonTogglable` (filled) · `IconButtonTogglableStandard` · `…Outline` · `…Tonal`.
   Each: type(round|square) × size(xs–xl) × width(narrow|default|wide) × state(5) × selected(2)
   = **300 each, 1,200 total** — the largest leaf in the system.

   4a filled (300) · 4b standard (300) · 4c outline (300) · **4d adds tonal (300) — leaf 4 complete at
   1,200/1,200.**

   Target verified against the .fig before building (owner ruling, after #134): METADATA enumerates
   `.Building Blocks/Icon button - togglable/<Size>/<Emphasis>/<Selection>` at 5 states each — 5 sizes
   × 4 emphases × 2 selections × 5 states — and the outer set adds type(2) × width(3). 5 × 2 × 3 × 5
   × 2 = **300 per generation, 1,200 for the leaf.** Two independent sources agree; no change to log.

   ⚠ The `standard` set was MISSING FROM THE ORIGINAL EXTRACTION — components/m3/ carried only three
   togglable families, which made the seed inventory’s 1,200 look like an over-count. The .fig has
   four (data-component="Icon button togglable - standard", node 58665:42416); it was materialized in
   this run. 1,200 was right. Logged as **#134**.

   Geometry is NOT restated here: it imports `ICON_BUTTON_LADDER` from `M3IconButton.jsx`, and the
   kit confirms they are the same ladder — `IconButtonTogglable`'s bodies measure 48/28/32 at XS,
   64×96 at LG narrow, 104×136 at XL narrow, exactly as the non-togglable set. One source of truth.
   That includes the **nested 48 dp target box**: `width` shrinks the paint, never the hit area.

   Colour roles, measured (`type=round|size=md|width=default`):
     filled    off `surface-container` / `on-surface-variant`   on `primary` / `on-primary`
     standard  off NO CONTAINER / `on-surface-variant`          on NO CONTAINER / `primary`
     outline   off NO CONTAINER + stroke / `on-surface-variant`  on `inverse-surface` / `inverse-on-surface`, NO stroke
     tonal     off `secondary-container` / `on-secondary-container`  on `secondary` / `on-secondary`

   Tonal does NOT invert (unlike outline, #132): it deepens within one colour family, container →
   base role. Recorded because three of the four generations behave differently on selection —
   filled deepens (surface-container → primary), standard changes ink only, outline inverts, tonal
   deepens. There is no single “selected” rule to generalise.
     disabled (either)  on-surface @ container opacity / on-surface @ content opacity

   **Standard is ink-only.** Neither selection state has a container — the state layer is the only
   fill that ever appears, and it is composed from the current ink. Selection is therefore carried by
   ink colour, the glyph’s fill axis and `aria-pressed`; there is no container change to lean on.
   That makes the paired glyph load-bearing rather than decorative, especially in high contrast where
   `primary` and `on-surface-variant` can resolve to the same near-white.

   ⚠ Note for reviewers: the unselected state is **not** the standard icon button. It carries a real
   `surface-container` fill — a neutral container that reads as "togglable, currently off" — where
   `M3IconButton generation="standard"` has no container at all. Both file and M3 agree; they are
   different components on purpose.

   Selection is never colour alone: `aria-pressed` carries it programmatically and the kit's paired
   glyphs (`Stars` → `StarsFilled`) carry it visually. Neither state is shadow-separated, so the
   standing HC-hairline rule does not apply.

   Rulings carried: #44 (48 dp floor via the target box) · #46 pressed radii 8/8/12/16/16 shared with
   every other button leaf · #47 square stops at 28 · #51/#52 canonical prop names — the kit's `type`
   is `shape`, and `selected` is a real boolean, not a variant string.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

function toggleRoles(theme, generation) {
  const v = theme.vars.palette.m3;
  /* 4b–4d extend this map; the component body does not change. */
  return {
    filled: {
      off: { container: v.surfaceContainer, ink: v.onSurfaceVariant },
      on: { container: v.primary, ink: v.onPrimary }
    },
    standard: {
      off: { container: 'transparent', ink: v.onSurfaceVariant },
      on: { container: 'transparent', ink: v.primary }
    },
    /* Outline INVERTS on selection rather than colouring — same pattern as the outlined toggle
       button (#132), and the stroke disappears because the fill has taken over the job. The kit
       strokes with outline-variant (1.62:1); this strokes with `outline` per ruling #60 / #133. */
    outline: {
      off: { container: 'transparent', ink: v.onSurfaceVariant, stroke: v.outline },
      on: { container: v.inverseSurface, ink: v.inverseOnSurface }
    },
    tonal: {
      off: { container: v.secondaryContainer, ink: v.onSecondaryContainer },
      on: { container: v.secondary, ink: v.onSecondary }
    }
  }[generation] || {
    off: { container: v.surfaceContainer, ink: v.onSurfaceVariant },
    on: { container: v.primary, ink: v.onPrimary }
  };
}

export function M3IconButtonToggle({
  generation = 'filled',
  size = 'md',
  shape = 'round',
  width = 'default',
  state = 'enabled',
  selected = false,
  icon = 'Stars',
  selectedIcon = 'StarsFilled',
  label,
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
  const step = ICON_BUTTON_LADDER[size] || ICON_BUTTON_LADDER.md;
  const role = toggleRoles(theme, generation)[selected ? 'on' : 'off'];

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

  const ink = disabled ? stateLayerColor(v.onSurface, st.disabledContent) : role.ink;
  const container = disabled
    ? (role.container === 'transparent' ? 'transparent' : stateLayerColor(v.onSurface, st.disabledContainer))
    : role.container;
  const layer = stateLayerColor(role.ink, disabled ? 0 : stateOpacity(live, st));
  /* Measured stroke widths: 1 px XS–MD, 2 px LG–XL — drawn as an inset shadow, as the kit does. */
  const strokeColor = role.stroke
    ? (disabled ? stateLayerColor(v.onSurface, st.disabledContainer) : role.stroke)
    : null;

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label || icon}
      title={label || icon}
      disabled={disabled}
      onClick={() => onChange && onChange(!selected)}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setFocused(true); }}
      onBlur={() => setFocused(false)}
      data-m3-icontoggle={generation}
      data-m3-size={size}
      data-m3-shape={shape}
      data-m3-width={width}
      data-m3-state={state}
      data-m3-selected={String(selected)}
      style={{
        /* The target box — never smaller than 48 dp in either axis, whatever `width` does. */
        appearance: 'none',
        margin: 0,
        padding: 0,
        border: 'none',
        background: 'none',
        minWidth: step.box,
        minHeight: step.box,
        display: 'grid',
        placeItems: 'center',
        cursor: disabled ? 'not-allowed' : 'pointer',
        outline: 'none',
        ...style
      }}
      {...rest}
    >
      <span
        style={{
          width: step.w[width] || step.w.default,
          height: step.h,
          display: 'grid',
          placeItems: 'center',
          boxSizing: 'border-box',
          borderRadius: radius,
          backgroundColor: container,
          backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
          boxShadow: strokeColor ? 'inset 0 0 0 ' + step.stroke + 'px ' + strokeColor : 'none',
          color: ink,
          transition: spatialTransition(theme, 'border-radius', 'fast') + ', ' + effectsTransition(theme, 'background-color'),
          ...(live === 'focused' && showFocusIndicator ? {
            outline: sp[3] / 4 + 'px solid ' + v.secondary,
            outlineOffset: sp[1] / 2
          } : null)
        }}
      >
        {/* The kit ships paired glyphs — the icon's fill axis is the non-colour selection cue. */}
        {children || <M3Icon name={selected ? selectedIcon : icon} size={step.glyph} />}
      </span>
    </button>
  );
}

export default M3IconButtonToggle;
