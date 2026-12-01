import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3ExtendedFab — Buttons leaf 6 of 10: EXTENDED FAB.
   Kit frame `Extended FAB` (node 57998:43095): Size(small|medium|large) × Color(6) × State(4) = **72**.

   ⚠ TARGET VERIFIED AGAINST THE .fig FIRST (ruling 2) — the extraction is wrong the same way the
   FAB was. `components/m3/ExtendedFAB.jsx` carries **16** variants on the older axis set
   (`configuration` = primary/secondary/tertiary/**surface**, no size axis). The .fig frame names its
   variants `Size=Small|Medium|Large, Color=…, State=…`. Logged as **#137**, the twin of #136.

   #55 — **no disabled state.** Four states only; `M3ExtendedFabState` has no `disabled` member.

   Content, not variants: the label is a text slot and the leading icon is optional. Neither is a
   variant axis, so neither inflates the 72 — the kit models both as content.

   Geometry measured from the frame at `Color=Primary, State=Enabled`:
     small  h 56, radius 16, padding 16, gap 8   (width 104 with the kit's one-word label)
     medium h 80, radius 20                       (width 146)
     large  h 96, radius 28                       (width 167)
   **Width is content-driven** — the measured widths are what the kit's placeholder label happens to
   produce, not fixed sizes. This component sets no width, exactly as #37/#45 required elsewhere.

   Standing HC rule: shadow-separated (level 3 rest, level 1 lowered, +1 on hover) → 1 dp `outline`
   hairline in high contrast, where this theme flattens shadows.

   Colours are the same six role pairs as the FAB, and for the same reason (#49): the extraction
   baked them as light-scheme literals and the component did not re-theme.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const EXTENDED_FAB_LADDER = {
  small: { height: 56, radius: 'large', glyph: 24, padInline: 16, gap: 8, type: 'labelLarge' },
  medium: { height: 80, radius: 'extraLarge', glyph: 28, padInline: 24, gap: 12, type: 'titleMedium' },
  large: { height: 96, radius: 'extraLarge', glyph: 36, padInline: 32, gap: 16, type: 'headlineSmall' }
};

function extendedFabColors(theme) {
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

export function M3ExtendedFab({
  size = 'small',
  color = 'primary',
  state = 'enabled',
  label = 'Label',
  icon = 'Add',
  showIcon = true,
  lowered = false,
  onClick,
  style,
  children,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, sh = theme.m3.shape, st = theme.m3.state;
  const v = theme.vars.palette.m3;
  const step = EXTENDED_FAB_LADDER[size] || EXTENDED_FAB_LADDER.small;
  const role = extendedFabColors(theme)[color] || extendedFabColors(theme).primary;
  const hc = !!theme.m3.highContrast;

  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  /* No `disabled` branch — #55. */
  const live = state !== 'enabled' ? state
    : pressed ? 'pressed' : focused ? 'focused' : hovered ? 'hovered' : 'enabled';

  const layer = stateLayerColor(role.ink, stateOpacity(live, st));
  const base = lowered ? 1 : 3;
  const level = live === 'hovered' ? Math.min(base + 1, theme.shadows.length - 1) : base;

  return (
    <button
      type="button"
      onClick={onClick}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setFocused(true); }}
      onBlur={() => setFocused(false)}
      data-m3-extfab={color}
      data-m3-size={size}
      data-m3-state={state}
      style={{
        appearance: 'none',
        margin: 0,
        border: 'none',
        boxSizing: 'border-box',
        /* No width: an extended FAB is sized by its label (#45's rule, same class). */
        height: step.height,
        paddingInline: step.padInline,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: step.gap,
        borderRadius: sh[step.radius],
        backgroundColor: role.container,
        backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
        color: role.ink,
        boxShadow: theme.shadows[level],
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
      {showIcon && <M3Icon name={icon} size={step.glyph} />}
      <span style={{ ...theme.typography[step.type], whiteSpace: 'nowrap' }}>{children || label}</span>
    </button>
  );
}

export default M3ExtendedFab;
