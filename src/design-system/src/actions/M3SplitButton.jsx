import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { buttonLadder } from './M3Button.jsx';
import { ICON_BUTTON_LADDER } from './M3IconButton.jsx';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3SplitButton — Buttons leaf 9 of 10: SPLIT BUTTON.
   Kit frame `Split button`, node 57994:15751 — **180 variants**, verified against the .fig before
   building (the last three leaves each turned up a target discrepancy; this one does not).

     Size(5: XSmall…XLarge) × Color(4: Filled/Tonal/Elevated/Outlined) × 9 STATE PAIRS = 180

   The state axis is NOT a 5×6 cross-product. The kit ships exactly nine `Leading state` /
   `Trailing state` combinations — only one half is ever non-enabled at a time, plus the both-disabled
   pair. Building 30 pairs would invent 21 variants the design does not have:

     enabled/enabled · enabled/hovered · enabled/focused · enabled/pressed · enabled/selected
     hovered/enabled · focused/enabled · pressed/enabled · disabled/disabled

   Two targets, one control. The leading half is the action; the trailing half opens a menu. They are
   separate buttons with separate states — that is the whole point of the component, and it is why
   `aria-haspopup`/`aria-expanded` belong on the trailing half only.

   MEASURED from the .fig (not the extraction):
     heights   32 / 40 / 56 / 96 / 136  — identical to ICON_BUTTON_LADDER, so it is imported, not
               restated. XS and SM paint 32/40 inside a 48 dp row (the nested-target pattern again).
     radii     outer corners are a pill; INNER corners 4/4/4/8/12 — extraSmall, small, medium tokens.
     gap       2 dp between the halves.
     trailing  48 / 48 / 56 / 96 / 136 wide, chevron 22 / 22 / 26 / 38 / 50.
     label     labelLarge / labelLarge / titleMedium / headlineSmall / headlineLarge — the common
               button ladder, so `buttonLadder()` supplies it.

   Roles, measured per colour:
     filled    primary / on-primary
     tonal     secondary-container / on-secondary-container
     elevated  surface-container-low / primary + a level-3 shadow
     outlined  no fill, on-surface-variant ink, 1 dp stroke

   Rulings applied:
   #133  the kit strokes outlined with `outline-variant` (1.62:1). Same call as the icon buttons —
         the role is swapped to `outline`, widths kept. A no-op in both HC schemes, where the two
         roles collapse to one value.
   #55-class  the trailing half's `selected` is a real kit state, not a hover artefact: chevron flips
         DOWN → UP and a persistent 10% layer stays on. Selection therefore survives colour loss.
   Standing HC rule: elevated is shadow-separated → 1 dp hairline in high contrast, shadows flat.
   #44/#45  XS/SM sit in a 48 dp row; MD/LG/XL pin no height and are sized by padding.
   #51/#52  canonical prop names — `size`, `color`, `leadingState`, `trailingState`.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* Measured numbers with no token behind them: the kit's own size ladder for this component.
   Paddings are the .fig's exact values. `inner` names a shape token, resolved in splitLadder(). */
export const SPLIT_MEASURED = {
  xs: { padBlock: 10, padStart: 12, padEnd: 10, chevron: 22, trailingW: 48 },
  sm: { padBlock: 10, padStart: 16, padEnd: 12, chevron: 22, trailingW: 48 },
  md: { padBlock: 16, padStart: 24, padEnd: 24, chevron: 26, trailingW: 56 },
  lg: { padBlock: 32, padStart: 48, padEnd: 48, chevron: 38, trailingW: 96 },
  xl: { padBlock: 48, padStart: 64, padEnd: 64, chevron: 50, trailingW: 136 }
};

/* The nine pairs the kit ships, in file order. Exported so a spec sheet cannot invent a tenth. */
export const SPLIT_STATE_PAIRS = [
  { leadingState: 'enabled', trailingState: 'enabled' },
  { leadingState: 'enabled', trailingState: 'hovered' },
  { leadingState: 'enabled', trailingState: 'focused' },
  { leadingState: 'enabled', trailingState: 'pressed' },
  { leadingState: 'enabled', trailingState: 'selected' },
  { leadingState: 'hovered', trailingState: 'enabled' },
  { leadingState: 'focused', trailingState: 'enabled' },
  { leadingState: 'pressed', trailingState: 'enabled' },
  { leadingState: 'disabled', trailingState: 'disabled' }
];

function splitLadder(theme, size) {
  const sp = theme.m3.spacing, sh = theme.m3.shape;
  const icon = ICON_BUTTON_LADDER[size] || ICON_BUTTON_LADDER.md;
  const m = SPLIT_MEASURED[size] || SPLIT_MEASURED.md;
  const inner = size === 'xl' ? sh.medium : size === 'lg' ? sh.small : sh.extraSmall;
  const gap = size === 'xs' ? sp[1] : size === 'lg' ? sp[3] : size === 'xl' ? sp[4] : sp[2];
  return {
    box: icon.box,
    /* The outer corner is a true pill: half the painted height — 16/20/28/48/68, exactly the .fig's
       values. NOT shape.full: a 9999 px radius makes CSS scale every OTHER corner on the same side
       toward zero, which silently flattens the 4/8/12 dp inner corners the kit draws. */
    outer: (size === 'xs' || size === 'sm' ? icon.h : icon.box) / 2,
    /* MD/LG/XL pin no height — padding sizes them (#45). XS/SM keep the kit's painted height. */
    painted: size === 'xs' || size === 'sm' ? icon.h : null,
    glyph: icon.glyph,
    inner,
    gap,
    type: (buttonLadder(theme)[size] || buttonLadder(theme).md).type,
    ...m
  };
}

function splitRoles(theme, color) {
  const v = theme.vars.palette.m3;
  switch (color) {
    case 'tonal':    return { container: v.secondaryContainer, ink: v.onSecondaryContainer, stroke: null, level: 0 };
    case 'elevated': return { container: v.surfaceContainerLow, ink: v.primary, stroke: null, level: 3 };
    case 'outlined': return { container: 'transparent', ink: v.onSurfaceVariant, stroke: v.outline, level: 0 };
    default:         return { container: v.primary, ink: v.onPrimary, stroke: null, level: 0 };
  }
}

/* One half of the control. Kept internal: a split button's halves are never used apart. */
function Half({
  theme, role, step, side, state, disabled, hc, children, label, ariaProps, onClick, width
}) {
  const sp = theme.m3.spacing, st = theme.m3.state;
  const v = theme.vars.palette.m3;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  const live = state !== 'enabled' ? state
    : pressed ? 'pressed' : focused ? 'focused' : hovered ? 'hovered' : 'enabled';
  /* `selected` is a resting state with its own layer, not a pointer state. */
  const layerOpacity = disabled ? 0
    : live === 'selected' ? st.pressed : stateOpacity(live, st);

  const ink = disabled ? stateLayerColor(v.onSurface, st.disabledContent) : role.ink;
  const container = disabled
    ? stateLayerColor(v.onSurface, st.disabledContainer)
    : role.container;
  const stroke = disabled
    ? (role.stroke ? stateLayerColor(v.onSurface, st.disabledContainer) : null)
    : role.stroke;
  const layer = stateLayerColor(role.ink, layerOpacity);
  const level = disabled ? 0 : (role.level && (live === 'hovered' ? role.level + 1 : role.level));
  const hcHairline = role.level && hc && !disabled;

  const pill = step.outer;
  const radius = side === 'leading'
    ? pill + 'px ' + step.inner + 'px ' + step.inner + 'px ' + pill + 'px'
    : step.inner + 'px ' + pill + 'px ' + pill + 'px ' + step.inner + 'px';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setFocused(true); }}
      onBlur={() => setFocused(false)}
      data-m3-half={side}
      data-m3-state={state}
      style={{
        appearance: 'none',
        border: 'none',
        background: 'none',
        padding: 0,
        margin: 0,
        /* The target: the full row height, so XS and SM clear 48 dp even though they paint 32/40. */
        minHeight: step.box,
        minWidth: sp[12],
        width: width || undefined,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        cursor: disabled ? 'not-allowed' : 'pointer',
        borderRadius: radius,
        outline: live === 'focused'
          ? sp[3] / 4 + 'px solid ' + v.secondary
          : 'none',
        outlineOffset: sp[1] / 2
      }}
      {...ariaProps}
    >
      {/* The painted container, inset inside the target. */}
      <div
        style={{
          boxSizing: 'border-box',
          width: '100%',
          height: step.painted || '100%',
          minHeight: step.painted || undefined,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: step.gap,
          paddingBlock: step.painted ? 0 : step.padBlock,
          borderRadius: radius,
          backgroundColor: container,
          backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
          color: ink,
          boxShadow: [
            stroke ? 'inset 0 0 0 ' + sp[1] / 4 + 'px ' + stroke : '',
            level && !hc ? theme.shadows[level] : ''
          ].filter(Boolean).join(', ') || 'none',
          outline: hcHairline ? sp[1] / 4 + 'px solid ' + v.outline : 'none',
          outlineOffset: -(sp[1] / 4),
          transition: effectsTransition(theme, 'background-color')
        }}
      >
        {children}
      </div>
    </button>
  );
}

export function M3SplitButton({
  size = 'md',
  color = 'filled',
  leadingState = 'enabled',
  trailingState = 'enabled',
  label = 'Label',
  showLeadingIcon = true,
  leadingIcon = 'StarsFilled',
  menuLabel = 'More options',
  groupLabel,
  onLeadingClick,
  onTrailingClick,
  style,
  children,
  ...rest
}) {
  const theme = useM3Theme();
  const step = splitLadder(theme, size);
  const role = splitRoles(theme, color);
  const hc = !!theme.m3.highContrast;
  const sp = theme.m3.spacing;

  const leadingDisabled = leadingState === 'disabled';
  const trailingDisabled = trailingState === 'disabled';
  const expanded = trailingState === 'selected';

  return (
    <div
      role="group"
      aria-label={groupLabel || label}
      data-m3-split={color}
      data-m3-size={size}
      data-m3-leading={leadingState}
      data-m3-trailing={trailingState}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: sp[1] / 2,
        minHeight: step.box,
        ...style
      }}
      {...rest}
    >
      <Half
        theme={theme} role={role} step={step} side="leading"
        state={leadingState} disabled={leadingDisabled} hc={hc}
        onClick={onLeadingClick}
      >
        <span style={{
          display: 'flex', alignItems: 'center', gap: step.gap,
          paddingInlineStart: step.padStart, paddingInlineEnd: step.padEnd
        }}>
          {showLeadingIcon && <M3Icon name={leadingIcon} size={step.glyph} />}
          <span style={{ ...step.type, whiteSpace: 'nowrap' }}>{children || label}</span>
        </span>
      </Half>

      <Half
        theme={theme} role={role} step={step} side="trailing"
        state={trailingState} disabled={trailingDisabled} hc={hc}
        width={step.trailingW}
        label={menuLabel}
        onClick={onTrailingClick}
        ariaProps={{ 'aria-haspopup': 'menu', 'aria-expanded': expanded }}
      >
        {/* The chevron flips DOWN → UP when the menu is open. Measured: the kit uses the up glyph for
            both `selected` and `pressed`, because pressing the trailing half is what opens the menu. */}
        <M3Icon
          name={expanded || trailingState === 'pressed' ? 'KeyboardArrowUp' : 'KeyboardArrowDown'}
          size={step.chevron}
        />
      </Half>
    </div>
  );
}

export default M3SplitButton;
