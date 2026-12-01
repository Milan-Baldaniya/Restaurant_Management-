import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3TimeField — Date & time pickers, building block 6 of 9: the keyboard-entry time cells.
   Two kit sets, 2 variants each = **4**, verified against the .fig first:
     `display`  52949:28115 / 28118 — 96 × 80, no label, time text 57 / 64      (Selected = false | true)
     `input`    52949:28127 / 28122 — 96 × 72 field + 7 gap + a 12 / 16 label   (Selected = false | true)
   Confirms the seed's .BB Input |2| + Direct-input |2|.

   #182 — THE FILE DOES NOT SAY WHICH SET IS WHICH. Both are named `Selected=False` / `Selected=True`;
   the extractor disambiguated them only as `SelectedFalse` and `SelectedFalse2`. They are told apart by
   geometry and content: 57 / 64 text with no label vs 45 / 52 text with a "Time label" beneath and a
   2 dp cursor. Named here for what they ARE — `display` and `input` — with the node ids recorded, since
   "Input" and "Direct-input" cannot be assigned from the file's own labels. Third instance of this
   pattern after #172 (Year vs Hour) and the two AM/PM sets.

   GEOMETRY (measured, exact)
     display   96 × 80, radius 8, fill surface-container-highest, ink on-surface, text 57 / 64
               selected: fill primary-container, ink on-primary-container
     input     field 96 × 72, radius 8, padding 9 / 16, fill surface-container-highest, text 45 / 52
               selected: fill primary-container, ink on-primary-container, **inset 2 dp primary ring**
               plus a 2 × 42 primary caret; label below at 12 / 16 / 0.4 in on-surface-variant, gap 7
     focus     indicator 100 × 84 (display) / 100 × 76 (input) at −2 / −2, radius 10 — OUTSIDE the box,
               which is why one `secondary` ring clears 3:1 here without following the fill (#181)

   THESE ARE TEXT ENTRY, SO THEY ARE REAL INPUTS. Each renders an `<input>` with an associated
   `<label>`: visible beneath the field for `input`, visually hidden but present for `display` (the file
   draws no label there, and an unlabelled number field is unusable). The accepted format is announced
   through `aria-describedby`, and an invalid entry sets `aria-invalid` AND says what is wrong in the
   supporting text — never colour alone (#147).

   #184 — the file calls the axis `Selected`, and the prop keeps that name for traceability, but the
   DOM does not advertise a selection: a textbox has no `aria-selected`, and which field is active is
   conveyed by its fill, its inset ring and real focus. The marker is `data-m3-active`.

   The caret is the browser's in both variants. The file draws a 2 × 42 primary rectangle because Figma
   cannot show a real one; reproducing it would put a second, fake caret beside the live one (#183).
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const TIME_FIELD_MEASURED = {
  display: { width: 96, height: 80, fontSize: 57, lineHeight: 64 },
  input:   { width: 96, height: 72, fontSize: 45, lineHeight: 52, padBlock: 9, padInline: 16, gap: 7 },
  focusInset: 2,      // the file's indicator sits 2 dp OUTSIDE the box
  focusRadius: 10,    // 8 dp box + 2 dp offset
  selectedRing: 2,    // the input variant's inset ring when selected
  labelTracking: '0.4px'
};

export const TIME_FIELD_VARIANTS = [
  ['display', false], ['display', true],
  ['input', false], ['input', true]
];

export function M3TimeField({
  variant = 'input',
  selected = false,
  state = 'enabled',
  value = '00',
  label = 'Hour',
  /** The accepted format, announced via aria-describedby — e.g. "24-hour format". */
  format = '2-digit, 24-hour format',
  invalid = false,
  /** Says what is wrong. Required when `invalid` — colour cannot carry it (#147). */
  supportingText,
  id,
  onChange,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, v = theme.vars.palette.m3;
  const m = TIME_FIELD_MEASURED[variant];
  /* Sanitised: React's useId emits ":r0:", a legal id but an invalid CSS selector. */
  const auto = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const fieldId = id || 'm3-time-' + auto;
  const formatId = fieldId + '-format';
  const errorId = fieldId + '-error';
  const [focused, setFocused] = React.useState(false);
  /* Real focus drives the ring; `state="focused"` pins it for a spec sheet, as every other component
     in this library does. Without the pin a proof depends on the WINDOW having focus — programmatic
     .focus() fired no onFocus when the preview was unfocused, and the dark board's F1/F2 failed while
     the component was correct. */
  const showRing = focused || state === 'focused';

  const ink = invalid ? v.error : selected ? v.onPrimaryContainer : v.onSurface;
  const fill = selected ? v.primaryContainer : v.surfaceContainerHighest;
  const describedBy = [formatId, invalid && supportingText ? errorId : null].filter(Boolean).join(' ');

  return (
    <div
      data-m3-time-field={variant}
      data-m3-active={String(selected)}
      data-m3-invalid={String(!!invalid)}
      style={{ display: 'inline-flex', flexDirection: 'column', gap: TIME_FIELD_MEASURED.input.gap, width: m.width, ...style }}
      {...rest}
    >
      <div style={{ position: 'relative', display: 'flex' }}>
        <input
          id={fieldId}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={onChange}
          /* READ-ONLY BY DECLARATION, NOT BY ACCIDENT. Without an onChange React silently makes a
             valued input read-only and warns — the behaviour is right but nothing states it, and
             assistive tech is never told. In the DIAL the hour and minute cells are a radiogroup the
             dial edits (#197): they are explicitly not typed into. So the display variant, and any
             field given no handler, says so. */
          readOnly={variant === 'display' || !onChange}
          /* Sweep C12 asks every valued input to declare its editability. A handler is invisible in the
             DOM, so a genuinely editable field says so — otherwise the sweep cannot tell it apart from
             the #201 defect it exists to catch. */
          data-m3-editable={variant !== 'display' && onChange ? '' : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-describedby={describedBy || undefined}
          aria-invalid={invalid ? 'true' : undefined}
          data-m3-time-input=""
          style={{
            appearance: 'none',
            boxSizing: 'border-box',
            width: '100%',
            height: m.height,
            margin: 0,
            paddingBlock: variant === 'input' ? TIME_FIELD_MEASURED.input.padBlock : 0,
            paddingInline: variant === 'input' ? TIME_FIELD_MEASURED.input.padInline : 0,
            border: 'none',
            borderRadius: theme.m3.shape.small,
            backgroundColor: fill,
            color: ink,
            textAlign: 'center',
            fontFamily: theme.typography.fontFamily,
            fontSize: m.fontSize,
            lineHeight: m.lineHeight + 'px',
            fontWeight: theme.typography.fontWeightRegular,
            /* The file's selected `input` field carries an inset 2 dp primary ring; `display` does not. */
            boxShadow: variant === 'input' && selected
              ? 'inset 0 0 0 ' + TIME_FIELD_MEASURED.selectedRing + 'px ' + v.primary
              : 'none',
            outline: 'none'
          }}
        />
        {/* The file's indicator sits OUTSIDE the box, so it is measured against the surface rather than
            the field's fill — the one place a single `secondary` ring is correct without following the
            fill (#181). */}
        {showRing && (
          <span
            aria-hidden="true"
            data-m3-focus-ring=""
            style={{
              position: 'absolute',
              inset: -TIME_FIELD_MEASURED.focusInset,
              borderRadius: TIME_FIELD_MEASURED.focusRadius,
              border: sp[1] / 2 + 'px solid ' + v.secondary,
              pointerEvents: 'none'
            }}
          />
        )}
      </div>

      {/* `input` shows its label; `display` has none in the file, so the label is present but hidden —
          an unlabelled number field cannot be used by anyone who cannot see the dial beside it. */}
      <label
        htmlFor={fieldId}
        data-m3-time-label={variant}
        style={variant === 'input'
          ? { ...theme.typography.bodySmall, letterSpacing: TIME_FIELD_MEASURED.labelTracking, color: v.onSurfaceVariant }
          : { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0, padding: 0, margin: -1 }}
      >
        {label}
      </label>

      {/* Always rendered, so the format is announced whether or not anything is wrong. */}
      <span
        id={formatId}
        data-m3-time-format=""
        style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0, padding: 0, margin: -1 }}
      >
        {format}
      </span>

      {invalid && supportingText && (
        <span
          id={errorId}
          data-m3-time-error=""
          style={{ ...theme.typography.bodySmall, letterSpacing: TIME_FIELD_MEASURED.labelTracking, color: v.error }}
        >
          {supportingText}
        </span>
      )}
    </div>
  );
}

export default M3TimeField;
