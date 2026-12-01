import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Checkbox — kit page `/Checkboxes/` (node 51859:5629 and siblings), **30 symbols**:
     type  = unselected | selected | indeterminate | error-unselected | error-selected
             | error-indeterminate
     state = enabled | hovered | focused | pressed | disabled
   6 × 5 = 30. Verified against the .fig before building: `/Checkboxes/components/` lists exactly
   these thirty and nothing else.

   Geometry measured from the .fig, not the extraction:
     root         48 × 48, padding 4          ← DISCREPANCY 146: the kit ALREADY meets the target
     state layer  40 × 40, radius 100 (circle)
     container    18 × 18, radius 2; unselected draws `inset 0 0 0 2px`, selected/indeterminate fill
     glyph        24 × 24 centred (CheckSmall / CheckIndeterminateSmall)

   Rulings applied:
   #65  error state layers are ERROR ROLE tokens, never the baked `rgba(179,38,30,…)` the extraction
        carries. The proof prints the resolved value per mode so the re-theme is visible.
   #66  disabled is per-part — 38% content, 12% container — NOT the kit's blanket `opacity: 0.38`
        on the root, which fades the state layer and any focus ring along with the box.
   #67  the VISUAL box stays 18 dp; the TARGET is the whole label row at ≥ 48 dp, and clicking the
        label toggles. Standalone (no label) keeps the kit's own 48 dp padded box. This is the fix
        that also covers radio buttons and chips.

   State-layer opacities come from the token scale — hover 8 / focus 10 / pressed 10 / drag 16.
   The kit draws focus and pressed at 12; same call as DISCREPANCY 143 for cards, recorded there.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* Measured in the .fig, off the spacing scale. Named once so the literal sweep has one place to look. */
export const CHECKBOX_MEASURED = { box: 18, boxRadius: 2, strokeWidth: 2 };

export const CHECKBOX_TYPES = [
  'unselected', 'selected', 'indeterminate',
  'error-unselected', 'error-selected', 'error-indeterminate'
];
export const CHECKBOX_STATES = ['enabled', 'hovered', 'focused', 'pressed', 'disabled'];

function checkboxRoles(theme, type) {
  const v = theme.vars.palette.m3;
  const error = type.indexOf('error') === 0;
  /* `on` = the box carries a mark. Derive EVERYTHING from it — an earlier version tested
     type.indexOf('selected') >= 0, and "unselected" contains "selected" at index 2, so all six
     unselected variants reported themselves as checked (wrong aria-checked, a disabled container
     fill they should not have, and a toggle that fired onChange(false) from the off state). */
  const on = type.indexOf('unselected') < 0;
  const filled = on;
  return {
    error: error,
    /* `on` drives the fill; `error` swaps the role pair. Nothing else differs between the two
       families — which is why six types need two booleans, not six branches. */
    fill: on ? (error ? v.error : v.primary) : 'transparent',
    ink: on ? (error ? v.onError : v.onPrimary) : 'transparent',
    stroke: on ? null : (error ? v.error : v.onSurface),
    /* The state layer takes the checkbox's own role, so an error checkbox ripples in error. */
    layerInk: error ? v.error : (on ? v.primary : v.onSurface),
    glyph: type.indexOf('indeterminate') >= 0 ? 'CheckIndeterminateSmall' : (on ? 'CheckSmall' : null),
    filled: filled
  };
}

export function M3Checkbox({
  type = 'unselected',
  state = 'enabled',
  label,
  supportingText,
  onChange,
  id,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, st = theme.m3.state, ts = theme.typography;
  const v = theme.vars.palette.m3;
  const role = checkboxRoles(theme, type);

  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  const disabled = state === 'disabled';
  const live = state !== 'enabled' ? state
    : pressed ? 'pressed' : focused ? 'focused' : hovered ? 'hovered' : 'enabled';

  /* #66 — per-part disabling. Content at 38%, container at 12%, and the state layer simply off.
     A blanket opacity would also fade the focus ring, which must stay visible. */
  const fill = disabled
    ? (role.filled ? stateLayerColor(v.onSurface, st.disabledContainer) : 'transparent')
    : role.fill;
  const ink = disabled
    ? (role.filled ? stateLayerColor(v.onSurface, st.disabledContent) : 'transparent')
    : role.ink;
  const stroke = disabled
    ? (role.stroke ? stateLayerColor(v.onSurface, st.disabledContent) : null)
    : role.stroke;

  /* #65 — the layer is composed from the ERROR role for error types, not a baked red. */
  const layer = stateLayerColor(role.layerInk, disabled ? 0 : stateOpacity(live, st));

  const checked = type.indexOf('indeterminate') >= 0 ? 'mixed' : role.filled;
  const hasLabel = label != null && label !== '';

  const box = (
    <span
      style={{
        width: sp[12],
        height: sp[12],
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        padding: sp[1],
        boxSizing: 'border-box'
      }}
    >
      <span
        data-m3-state-layer=""
        style={{
          width: sp[10],
          height: sp[10],
          borderRadius: theme.m3.shape.full,
          display: 'grid',
          placeItems: 'center',
          backgroundColor: layer,
          outline: live === 'focused' && !disabled
            ? sp[1] / 2 + 'px solid ' + v.secondary
            : 'none',
          outlineOffset: 0,
          transition: effectsTransition(theme, 'background-color')
        }}
      >
        <span
          style={{
            position: 'relative',
            width: CHECKBOX_MEASURED.box,
            height: CHECKBOX_MEASURED.box,
            borderRadius: CHECKBOX_MEASURED.boxRadius,
            backgroundColor: fill,
            boxShadow: stroke ? 'inset 0 0 0 ' + CHECKBOX_MEASURED.strokeWidth + 'px ' + stroke : 'none',
            display: 'grid',
            placeItems: 'center',
            color: ink
          }}
        >
          {/* The glyph is 24 on an 18 box — deliberately larger, so it must be centred rather than
              laid out: an over-sized grid item resolves to the track's start edge, which pushed the
              mark down and right of the box. Absolute centring overhangs 3 dp evenly instead. */}
          {role.glyph && (
            <M3Icon
              name={role.glyph}
              size={sp[6]}
              style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }}
            />
          )}
        </span>
      </span>
    </span>
  );

  /* Standalone: the kit's own 48 dp padded box already satisfies the target (#146), so the control
     is the box itself. */
  if (!hasLabel) {
    return (
      <span
        role="checkbox"
        id={id}
        aria-checked={checked}
        aria-disabled={disabled || undefined}
        aria-invalid={role.error || undefined}
        tabIndex={disabled ? undefined : 0}
        data-m3-checkbox={type}
        data-m3-state={state}
        onClick={() => !disabled && onChange && onChange(!role.filled)}
        onKeyDown={(e) => { if (!disabled && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); onChange && onChange(!role.filled); } }}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => { setHovered(false); setPressed(false); }}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onFocus={(e) => { if (e.target.matches(':focus-visible')) setFocused(true); }}
        onBlur={() => setFocused(false)}
        style={{
          display: 'inline-grid',
          placeItems: 'center',
          cursor: disabled ? 'not-allowed' : 'pointer',
          outline: 'none',
          ...style
        }}
        {...rest}
      >
        {box}
      </span>
    );
  }

  /* #67 — with a label, the ROW is the control: ≥ 48 dp tall, and the whole row toggles. */
  return (
    <span
      role="checkbox"
      id={id}
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      aria-invalid={role.error || undefined}
      tabIndex={disabled ? undefined : 0}
      data-m3-checkbox={type}
      data-m3-state={state}
      onClick={() => !disabled && onChange && onChange(!role.filled)}
      onKeyDown={(e) => { if (!disabled && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); onChange && onChange(!role.filled); } }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setFocused(true); }}
      onBlur={() => setFocused(false)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: sp[1],
        minHeight: sp[12],
        paddingRight: sp[3],
        boxSizing: 'border-box',
        borderRadius: theme.m3.shape.small,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: 1,
        outline: 'none',
        WebkitTapHighlightColor: 'transparent',
        ...style
      }}
      {...rest}
    >
      {box}
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <span style={{
          ...ts.bodyLarge,
          color: disabled
            ? stateLayerColor(v.onSurface, st.disabledContent)
            : (role.error ? v.error : v.onSurface)
        }}>{label}</span>
        {supportingText && (
          <span style={{
            ...ts.bodySmall,
            color: disabled
              ? stateLayerColor(v.onSurface, st.disabledContent)
              : (role.error ? v.error : v.onSurfaceVariant)
          }}>{supportingText}</span>
        )}
      </span>
    </span>
  );
}

export default M3Checkbox;
