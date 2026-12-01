import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { TEXTFIELD_MEASURED } from '../text-inputs/M3TextField.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3DateTextField — the outlined field the input date picker puts a typed date into.

   #196 RESOLVED (2026-08-16), the fold done at the SOURCE-OF-TRUTH level: this component's two
   bodies ARE the Text fields family's (StyleOutlinedStateEnabledText5 / StyleOutlinedStateFocusedText6,
   both in the proven 120 of `textfields/M3TextField.jsx`), so every shared constant below now
   DERIVES from `TEXTFIELD_MEASURED` — the two components cannot drift. What stays picker-specific
   is exactly what the family does not model, and why this adapter still exists:
   a `surface` prop (the floating label paints the SURROUNDING surface to cut the notch — inside a
   picker that is `surface-container-high`, not `surface`), an always-visible placeholder (the date
   format), fluid width, and the invalid treatment wired to aria-invalid + supporting text (#147).
   The DOM contract ([data-m3-date-field], real <input>, notch strip) is unchanged — the four picker
   boards were RC-re-run against this build.
   The OTHER half of #196's premise was wrong and is ruled so: `M3TimeField`'s symbols are
   52949:28115…28127 — the Date & time pickers' OWN building blocks (96×80 / 96×72 cells, 57/64
   display type), not Text-fields bodies — it stays a picker block and does not fold. */

export const DATE_FIELD_MEASURED = {
  /* Derived, not copied — #196: one source of truth with the Text fields family. */
  height: TEXTFIELD_MEASURED.fieldH,
  radius: TEXTFIELD_MEASURED.radius,
  ringEnabled: TEXTFIELD_MEASURED.border.rest,
  ringFocused: TEXTFIELD_MEASURED.border.focus,
  labelLeft: -4,
  labelTop: -12,
  labelHeight: TEXTFIELD_MEASURED.label.floatLine,
  supportingTop: TEXTFIELD_MEASURED.fieldH,
  supportingHeight: TEXTFIELD_MEASURED.supporting.h,
  inputTracking: TEXTFIELD_MEASURED.label.ls,
  labelTracking: TEXTFIELD_MEASURED.label.floatLs
};

export function M3DateTextField({
  label = 'Date',
  value = '',
  placeholder = 'mm/dd/yyyy',
  supportingText = 'Supporting text',
  state = 'enabled',
  invalid = false,
  surface,
  id,
  onChange,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, ts = theme.typography, v = theme.vars.palette.m3;
  const auto = React.useId();
  const fieldId = id || auto;
  const supportId = fieldId + '-support';
  const m = DATE_FIELD_MEASURED;

  const [focused, setFocused] = React.useState(false);
  const live = invalid ? 'invalid' : (state === 'focused' || focused ? 'focused' : 'enabled');
  const accent = live === 'invalid' ? v.error : live === 'focused' ? v.primary : v.outline;
  const labelInk = live === 'invalid' ? v.error : live === 'focused' ? v.primary : v.onSurfaceVariant;
  const ring = live === 'enabled' ? m.ringEnabled : m.ringFocused;

  return (
    <div
      data-m3-date-field={live}
      style={{ position: 'relative', height: m.height, minWidth: 0, ...style }}
      {...rest}
    >
      <div style={{
        position: 'relative',
        height: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        gap: sp[1],
        paddingInline: sp[4],
        paddingBlock: sp[1],
        borderRadius: m.radius,
        /* At rest the outline is the file's inset ring. When focused that ring IS the focus indicator —
           M3 does not add a second one — so it is drawn as a marked overlay instead, because a
           box-shadow is invisible to the focus check and the field would read as having no indicator
           at all. One ring either way; only the mechanism changes. */
        boxShadow: live === 'enabled' ? 'inset 0 0 0 ' + ring + 'px ' + accent : 'none'
      }}>
        {live !== 'enabled' && (
          <span
            aria-hidden="true"
            data-m3-focus-ring=""
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: m.radius,
              border: ring + 'px solid ' + accent,
              pointerEvents: 'none'
            }}
          />
        )}
        <input
          id={fieldId}
          type="text"
          value={value}
          placeholder={placeholder}
          aria-invalid={invalid ? 'true' : undefined}
          aria-describedby={supportingText ? supportId : undefined}
          onChange={onChange}
          /* #201, same defect as M3TimeField: a valued input with no handler is read-only whether or
             not anyone says so. Declared here rather than left for React to impose silently. Caught by
             the retro content-distinctness pass, not by a check — C12 postdates this board. */
          readOnly={!onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            ...ts.bodyLarge,
            letterSpacing: m.inputTracking,
            flexGrow: 1,
            minWidth: 0,
            width: '100%',
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: v.onSurface,
            padding: 0
          }}
        />
        {/* The floating label paints the SURROUNDING surface behind itself — that opaque strip is what
            notches the outline. `surface` must therefore be whatever the field sits on; it defaults to
            the picker's surface-container-high rather than to the page surface. */}
        <label
          htmlFor={fieldId}
          style={{
            position: 'absolute',
            left: m.labelLeft,
            top: m.labelTop,
            height: m.labelHeight,
            display: 'flex',
            alignItems: 'center',
            paddingInline: sp[1],
            boxSizing: 'border-box',
            backgroundColor: surface || v.surfaceContainerHigh,
            ...ts.bodySmall,
            letterSpacing: m.labelTracking,
            color: labelInk,
            whiteSpace: 'nowrap'
          }}
        >
          {label}
        </label>
      </div>
      {supportingText && (
        <span
          id={supportId}
          style={{
            position: 'absolute',
            left: 0,
            top: m.supportingTop,
            height: m.supportingHeight,
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'flex-start',
            paddingInline: sp[4],
            paddingBlock: sp[1],
            ...ts.bodySmall,
            letterSpacing: m.labelTracking,
            color: invalid ? v.error : v.onSurfaceVariant,
            whiteSpace: 'nowrap'
          }}
        >
          {supportingText}
        </span>
      )}
    </div>
  );
}

export default M3DateTextField;
