import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3IconButton — Buttons leaf 3 of 10: ICON BUTTONS.
   Kit sets: `IconButton` (filled) · `IconButtonStandard` · `IconButtonOutline` · `IconButtonTonal`.
   Each: type(round|square) × size(xs–xl) × width(narrow|default|wide) × state(5) = **150 each, 600.**

   Sub-run 3a built filled + standard (300). **Sub-run 3b adds outlined + tonal (300) — leaf 3 is now
   complete at 600/600.**

   The WIDTH axis is real (#34.7) and unique to this leaf: it changes the visual container's width
   while the height and the glyph stay fixed, so an icon button can sit in a dense row (narrow) or
   stand alone (wide) without changing size class. All three are built.

   ⚠ **Two nested boxes, and the difference matters.** Measured from `IconButtonStandard.jsx`:
   XS and SM draw a 32 / 40 dp visual container inside a **48 dp target box**; MD and up have no
   separate box because the container already exceeds 48. So `narrow` shrinks the *visual*, never the
   target — an XS narrow button is 28 dp of paint inside 48 dp of hit area. That is what makes the
   doc's "narrow reduces width — verify the target" safe here, and it is why this component always
   renders the outer box.

   Colour roles, measured:
     filled     `primary` container / `on-primary` ink
     standard   no container / `on-surface-variant` ink — the toolbar and app-bar default
     outlined   no container / `on-surface-variant` ink + a SIZE-DEPENDENT stroke (1 px xs–md,
                2 px lg–xl) — the kit draws it as `inset 0 0 0 Npx`, not a border
     tonal      `secondary-container` / `on-secondary-container`
   No generation in this leaf is shadow-separated, so the standing HC-hairline rule does not apply —
   outlined already carries a real stroke, tonal is a fill. Recorded so the omission reads as a
   decision, not a miss.

   ⚠ **The stroke role is changed on purpose.** The kit strokes every outlined icon button with
   `outline-variant` — the same 1.62:1 role DISCREPANCIES #60 rejected for outlined cards. This
   component strokes with `outline` instead, per the owner's ruling on #60, and keeps the kit's
   measured widths. Logged as **#133**: a deliberate deviation, not a transcription error.

   Rulings carried: #44 the 48 dp floor (here as the target box) · #46 one pressed radius per size,
   shared by both shapes — 8/8/12/16/16, identical to common buttons · #47 square radius stops
   growing at LG (28) · #51/#52 canonical prop names — the kit's `type` is `shape` here, matching
   every other button leaf, and no `style2`/`configuration` mix.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* Measured ladder — `IconButtonStandard.jsx`, all 150 variant keys read directly. `box` is the
   target box; `w` is the visual container per width axis; `glyph` is the icon's drawn size. Held as
   plain numbers because nothing in tokens.css expresses a component's own size ladder. */
export const ICON_BUTTON_LADDER = {
  xs: { box: 48, h: 32, glyph: 20, w: { narrow: 28, default: 32, wide: 40 }, square: 12, pressed: 8, stroke: 1 },
  sm: { box: 48, h: 40, glyph: 24, w: { narrow: 32, default: 40, wide: 52 }, square: 12, pressed: 8, stroke: 1 },
  md: { box: 56, h: 56, glyph: 24, w: { narrow: 48, default: 56, wide: 72 }, square: 16, pressed: 12, stroke: 1 },
  lg: { box: 96, h: 96, glyph: 32, w: { narrow: 64, default: 96, wide: 128 }, square: 28, pressed: 16, stroke: 2 },
  xl: { box: 136, h: 136, glyph: 40, w: { narrow: 104, default: 136, wide: 184 }, square: 28, pressed: 16, stroke: 2 }
};

function iconEmphasis(theme, generation) {
  const v = theme.vars.palette.m3;
  if (generation === 'standard') return { container: 'transparent', ink: v.onSurfaceVariant };
  if (generation === 'outlined') return { container: 'transparent', ink: v.onSurfaceVariant, stroke: v.outline };
  if (generation === 'tonal') return { container: v.secondaryContainer, ink: v.onSecondaryContainer };
  return { container: v.primary, ink: v.onPrimary };
}

export function M3IconButton({
  generation = 'filled',
  size = 'md',
  shape = 'round',
  width = 'default',
  state = 'enabled',
  icon = 'Settings',
  label,
  showFocusIndicator = true,
  morph = true,
  onClick,
  type = 'button',
  style,
  children,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, sh = theme.m3.shape, st = theme.m3.state;
  const v = theme.vars.palette.m3;
  const step = ICON_BUTTON_LADDER[size] || ICON_BUTTON_LADDER.md;
  const role = iconEmphasis(theme, generation);

  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  const disabled = state === 'disabled';
  const live = state !== 'enabled' ? state
    : pressed ? 'pressed' : focused ? 'focused' : hovered ? 'hovered' : 'enabled';

  const resting = shape === 'square' ? step.square : sh.full;
  const radius = live === 'pressed' && morph ? step.pressed : resting;

  const ink = disabled ? stateLayerColor(v.onSurface, st.disabledContent) : role.ink;
  const container = disabled
    ? (role.container === 'transparent' ? 'transparent' : stateLayerColor(v.onSurface, st.disabledContainer))
    : role.container;
  const layer = stateLayerColor(role.ink, disabled ? 0 : stateOpacity(live, st));
  /* Drawn as an inset shadow, exactly as the kit does — a border would change the box and shift the
     glyph off centre at the 2 px sizes. Disabled dims the stroke with the container opacity. */
  const strokeColor = role.stroke
    ? (disabled ? stateLayerColor(v.onSurface, st.disabledContainer) : role.stroke)
    : null;
  const strokeShadow = strokeColor ? 'inset 0 0 0 ' + step.stroke + 'px ' + strokeColor : 'none';

  return (
    <button
      type={type}
      aria-label={label || icon}
      title={label || icon}
      disabled={disabled}
      onClick={onClick}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setFocused(true); }}
      onBlur={() => setFocused(false)}
      data-m3-iconbutton={generation}
      data-m3-size={size}
      data-m3-shape={shape}
      data-m3-width={width}
      data-m3-state={state}
      style={{
        /* The target box. Never smaller than 48 in either axis, whatever `width` does to the paint. */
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
          /* The visual container — this is what the width axis changes. */
          width: step.w[width] || step.w.default,
          height: step.h,
          display: 'grid',
          placeItems: 'center',
          boxSizing: 'border-box',
          borderRadius: radius,
          backgroundColor: container,
          backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
          boxShadow: strokeShadow,
          color: ink,
          transition: spatialTransition(theme, 'border-radius', 'fast') + ', ' + effectsTransition(theme, 'background-color'),
          ...(live === 'focused' && showFocusIndicator ? {
            outline: sp[3] / 4 + 'px solid ' + v.secondary,
            outlineOffset: sp[1] / 2
          } : null)
        }}
      >
        {children || <M3Icon name={icon} size={step.glyph} />}
      </span>
    </button>
  );
}

export default M3IconButton;
