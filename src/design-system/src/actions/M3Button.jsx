import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Button — Buttons leaf 1 of 10: COMMON BUTTONS.
   Kit sets: `Button3` (filled, 2025 Expressive) · `ButtonTonal` · `ButtonElevated` · `ButtonOutline`
   · `ButtonText`. Each carries type(round|square) × size(xs–xl) × state(5) = 50 → **250 variants.**

   One component, five emphases, because the five kit sets differ only in their colour roles: the
   ladder, the shape morph and the states are identical across all five (measured — buttons.md).

   Rulings applied:
   #43  the legacy `Button` generation is NOT rebuilt here. It stays `@deprecated → Button3` in
        `components/m3/`, untokenized, excluded from sweeps. This component is the Expressive one.
   #44  XS and SM are **48 dp** tall, not 32/40. Nothing in this ladder needs a padded hit area.
   #45  MD, LG and XL **pin no height** — padding + line height size them. Same class as #37.
   #46  round and square share ONE pressed geometry per size — the Expressive shape morph. 50 keys
        collapse to 45 bodies in the kit and the 5 shared ones are exactly the pressed pairs.
   #47  the square radius stops growing at LG (LG and XL both 28); round is a pill at every size.
   #51  ONE canonical prop name per axis: `variant` (emphasis) · `size` · `shape` · `state`. The kit
        ships the same axis under four different names (`style2`, `configuration`, `color`,
        `style2`); those are extractor artifacts and are not reproduced.
   #52  no single-value unions and no "N plus four booleans" APIs. Every axis here is a real union.
   Noted for leaf 5 (FAB): six colours × size, and **NO disabled state** (#55) — correct by design.

   Token discipline: colours are theme.vars.palette.m3.*; radii are theme.m3.shape.*; the type ladder
   is theme.typography.*; spacing is theme.m3.spacing[n]. The two off-scale paddings the kit measures
   are named once in BUTTON_MEASURED.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* The kit's two off-scale vertical paddings (buttons.md, measured size ladder). Every other
   dimension in this component resolves to a spacing or shape token. */
export const BUTTON_MEASURED = { paddingBlockXs: 6, paddingBlockSm: 10 };

/* Measured size ladder — buttons.md. `height: null` means content-sized (#45).
   Exported because every button generation in this family shares it: toggle buttons, and the
   remaining leaves, must not restate these numbers. */
export function buttonLadder(theme) {
  const sp = theme.m3.spacing, sh = theme.m3.shape, ts = theme.typography;
  const medium = theme.typography.fontWeightMedium;
  return {
    xs: { height: sp[12], padBlock: BUTTON_MEASURED.paddingBlockXs, padInline: sp[3], type: ts.labelLarge, square: sh.medium, pressed: sh.small },
    sm: { height: sp[12], padBlock: BUTTON_MEASURED.paddingBlockSm, padInline: sp[4], type: ts.labelLarge, square: sh.medium, pressed: sh.small },
    md: { height: null, padBlock: sp[4], padInline: sp[6], type: ts.titleMedium, square: sh.large, pressed: sh.medium },
    lg: { height: null, padBlock: sp[8], padInline: sp[12], type: { ...ts.headlineSmall, fontWeight: medium }, square: sh.extraLarge, pressed: sh.large },
    xl: { height: null, padBlock: sp[12], padInline: sp[16], type: { ...ts.headlineLarge, fontWeight: medium }, square: sh.extraLarge, pressed: sh.large }
  };
}

/* Emphasis → colour roles. filled > tonal > elevated / outlined > text. */
function emphasis(theme, variant) {
  const v = theme.vars.palette.m3;
  switch (variant) {
    case 'tonal':    return { container: v.secondaryContainer, ink: v.onSecondaryContainer, border: null, level: 0 };
    case 'elevated': return { container: v.surfaceContainerLow, ink: v.primary, border: null, level: 1 };
    case 'outlined': return { container: 'transparent', ink: v.primary, border: v.outline, level: 0 };
    case 'text':     return { container: 'transparent', ink: v.primary, border: null, level: 0 };
    default:         return { container: v.primary, ink: v.onPrimary, border: null, level: 0 };
  }
}

export function M3Button({
  variant = 'filled',
  size = 'md',
  shape = 'round',
  state = 'enabled',
  label = 'Save',
  showIcon = false,
  icon = 'Add',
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
  const step = buttonLadder(theme)[size] || buttonLadder(theme).md;
  const role = emphasis(theme, variant);
  const hc = !!theme.m3.highContrast;

  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  /* Precedence never stacks: disabled > pressed > focused > hovered > enabled (buttons.md). */
  const disabled = state === 'disabled';
  const live = state !== 'enabled' ? state
    : pressed ? 'pressed' : focused ? 'focused' : hovered ? 'hovered' : 'enabled';

  /* #46 — both shapes converge on one pressed radius per size; #47 — square stops growing at LG. */
  const resting = shape === 'square' ? step.square : sh.full;
  const radius = live === 'pressed' && morph ? step.pressed : resting;

  const ink = disabled ? stateLayerColor(v.onSurface, st.disabledContent) : role.ink;
  const container = disabled
    ? (role.container === 'transparent' ? 'transparent' : stateLayerColor(v.onSurface, st.disabledContainer))
    : role.container;
  const border = disabled
    ? (role.border ? stateLayerColor(v.onSurface, st.disabledContainer) : null)
    : role.border;

  const layer = stateLayerColor(role.ink, disabled ? 0 : stateOpacity(live, st));
  /* Elevated raises on hover (level 1 → 2). In high contrast the theme flattens every shadow, so the
     elevated treatment would lose its only separator — it takes a hairline outline instead. */
  const level = role.level && (live === 'hovered' ? role.level + 1 : role.level);

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setFocused(true); }}
      onBlur={() => setFocused(false)}
      data-m3-variant={variant}
      data-m3-size={size}
      data-m3-shape={shape}
      data-m3-state={state}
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
        /* State layer as a gradient over the container: the container colour and the label colour
           both stay pinned, which is what makes hover change the whole button, not just the box. */
        backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
        color: ink,
        border: border ? sp[1] / 4 + 'px solid ' + border : 'none',
        boxShadow: level ? theme.shadows[level] : 'none',
        outline: (variant === 'elevated' && hc && !disabled) ? sp[1] / 4 + 'px solid ' + v.outline : 'none',
        outlineOffset: 0,
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: spatialTransition(theme, 'border-radius', 'fast') + ', ' + effectsTransition(theme, 'background-color'),
        ...(live === 'focused' && showFocusIndicator ? { position: 'relative' } : null),
        ...style
      }}
      {...rest}
    >
      {live === 'focused' && showFocusIndicator && (
        <span
          aria-hidden="true"
          data-m3-focus-ring=""
          style={{
            position: 'absolute',
            inset: -(sp[3] / 4 + sp[1] / 2),
            borderRadius: radius,
            border: sp[3] / 4 + 'px solid ' + v.secondary,
            pointerEvents: 'none'
          }}
        />
      )}
      {showIcon && (
        <span style={{ width: sp[10], height: sp[10], display: 'grid', placeItems: 'center', flexShrink: 0 }}>
          <M3Icon name={icon} size={sp[6]} />
        </span>
      )}
      <span style={{ ...step.type, whiteSpace: 'nowrap' }}>{children || label}</span>
    </button>
  );
}

export default M3Button;
