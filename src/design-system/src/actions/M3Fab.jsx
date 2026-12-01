import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Fab — Buttons leaf 5 of 10: FAB.
   Kit frame `FAB` (node 57998:43426): Size(default|medium|large) × Color(6) × State(4) = **72**.

   ⚠ TARGET VERIFIED AGAINST THE .fig FIRST (ruling 2) — and the extraction is wrong.
   `components/m3/FAB.jsx` carries **16** variants on an older axis set (`style2` =
   primary/secondary/tertiary/**surface**, no size axis). The .fig's shipping FAB frame names its
   variants `Size=… , Color=… , State=…` with **six** colours and **three** sizes. Same trap as #43
   (`Button` vs `Button3`): the extraction preserved a superseded generation. Logged as **#136**;
   this component follows the .fig, not the extraction.

   #55 — **there is no disabled state, and that is correct.** The kit ships exactly four states
   (enabled, hovered, focused, pressed). A FAB is the screen's primary action; if it is unavailable,
   remove it or explain why — do not grey it out. `state` has no `disabled` member on purpose.

   #49 — the extraction baked this component's six colours as light-scheme literals, which is why
   the FAB did not re-theme. Every colour here is a `theme.vars.palette.m3.*` role pair; the render
   proof prints each role's runtime value against the literal it replaced, in all four schemes.
   (The literals themselves live in DISCREPANCIES #49 and in the proof board's BAKED_LIGHT map —
   deliberately NOT repeated here, so the library's literal sweep stays unambiguous.)

   Standing HC rule — the FAB is shadow-separated (level 3 at rest), and this theme flattens shadows
   in high contrast, so it takes a 1 dp `outline` hairline there. Same rule as #39, #60 and the
   elevated button.

   Geometry measured from the .fig frame, `Color=Primary, State=Enabled` at each size:
     default  56 × 56, radius 16 · medium  80 × 80, radius 20 · large  96 × 96, radius 28
   Icon 24 / 28 / 36 respectively (M3's FAB icon ladder; the kit draws `stars_filled` at these sizes).
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const FAB_LADDER = {
  default: { box: 56, radius: 'large', glyph: 24 },
  medium: { box: 80, radius: 'extraLarge', glyph: 28 },
  large: { box: 96, radius: 'extraLarge', glyph: 36 }
};

/* The kit's six colours, each a container/on- role pair. `surface` from the old set is deliberately
   absent — see #136. */
function fabColors(theme) {
  const v = theme.vars.palette.m3;
  return {
    primary: { container: v.primary, ink: v.onPrimary },
    secondary: { container: v.secondary, ink: v.onSecondary },
    tertiary: { container: v.tertiary, ink: v.onTertiary },
    'primary-container': { container: v.primaryContainer, ink: v.onPrimaryContainer },
    'secondary-container': { container: v.secondaryContainer, ink: v.onSecondaryContainer },
    'tertiary-container': { container: v.tertiaryContainer, ink: v.onTertiaryContainer }
  };
}

export function M3Fab({
  size = 'default',
  color = 'primary',
  state = 'enabled',
  icon = 'Add',
  label,
  lowered = false,
  onClick,
  style,
  children,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, sh = theme.m3.shape, st = theme.m3.state;
  const v = theme.vars.palette.m3;
  const step = FAB_LADDER[size] || FAB_LADDER.default;
  const role = fabColors(theme)[color] || fabColors(theme).primary;
  const hc = !!theme.m3.highContrast;

  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  /* No `disabled` branch anywhere in this component — #55. */
  const live = state !== 'enabled' ? state
    : pressed ? 'pressed' : focused ? 'focused' : hovered ? 'hovered' : 'enabled';

  const layer = stateLayerColor(role.ink, stateOpacity(live, st));
  /* Rest level 3, lowered level 1 — M3's two FAB elevations. Hover raises one step. */
  const base = lowered ? 1 : 3;
  const level = live === 'hovered' ? Math.min(base + 1, theme.shadows.length - 1) : base;

  return (
    <button
      type="button"
      aria-label={label || icon}
      title={label || icon}
      onClick={onClick}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setFocused(true); }}
      onBlur={() => setFocused(false)}
      data-m3-fab={color}
      data-m3-size={size}
      data-m3-state={state}
      style={{
        appearance: 'none',
        margin: 0,
        padding: 0,
        border: 'none',
        boxSizing: 'border-box',
        width: step.box,
        height: step.box,
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        borderRadius: sh[step.radius],
        backgroundColor: role.container,
        backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
        color: role.ink,
        boxShadow: theme.shadows[level],
        /* Shadow is not a legal HC separator (standing rule) — hairline instead. */
        outline: hc ? sp[1] / 4 + 'px solid ' + v.outline : 'none',
        outlineOffset: 0,
        cursor: 'pointer',
        transition: effectsTransition(theme, 'box-shadow', 'background-color'),
        ...(live === 'focused' ? {
          outline: sp[3] / 4 + 'px solid ' + v.secondary,
          outlineOffset: sp[1] / 2
        } : null),
        ...style
      }}
      {...rest}
    >
      {children || <M3Icon name={icon} size={step.glyph} />}
    </button>
  );
}

export default M3Fab;
