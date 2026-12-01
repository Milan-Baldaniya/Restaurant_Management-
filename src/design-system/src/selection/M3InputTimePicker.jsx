import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3Button } from '../actions/M3Button.jsx';
import { M3TimeField } from './M3TimeField.jsx';
import { M3PeriodSelector } from './M3PeriodSelector.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3InputTimePicker — Date & time pickers, composed picker 5 of 5: the KEYBOARD-ENTRY time picker.
   CLOSES the family. Kit set: `Format=12 hour` 52949:28054 · `Format=24 hour`.
   TARGET VERIFIED AGAINST THE .fig FIRST: **2**.

   GEOMETRY (measured, exact)
     12-hour   328 × 243 · 24-hour **264 × 243** — narrower, because the period selector is gone (#199
               again: absent, not hidden). Radius 28, surface-container-high, column, gap 20.
     header    40 tall · padding 24 · "Enter time" 12 / 16 tracking 0.5 weight 500 on-surface-variant
     body      column, gap 10, centred, growing — one 95 dp input row, padding 0 / 24, gap 12
     fields    hour and minute each 96 × 95, the inner box 72 tall at radius 8, digits at 45 dp,
               each with its own supporting label beneath at 12 dp
     period    52 × 72 (12-hour only) — shorter than the dial's 52 × 80
     actions   68 tall · padding 0 / 24 / 20 / 12 · a 48 × 48 button back to the DIAL · Cancel 76 × 48
               · OK 51 × 48 in a 135 dp group

   #197's OTHER HALF. The dial's hour and minute cells are a radiogroup the dial edits — explicitly
   not typed into. THIS is the text-entry path: real `input`s with associated labels, an announced
   format, and errors carried by `aria-invalid` plus supporting text (#147). The two pickers swap via
   the corner button, and that swap is the whole reason both exist. So `M3TimeField` is mounted here
   in its `input` variant with an `onChange` — the one place its fields are genuinely editable, which
   is why #201's `readOnly` fallback is scoped to "no handler" rather than to the component.

   #196 RESOLVED (2026-08-16): `M3DateTextField` now derives from the real Text fields family's
   `TEXTFIELD_MEASURED`; `M3TimeField` is RULED a picker building block (52949:*, 96-wide cells) —
   it is not a Text-fields body and does not fold.

   Blocks reused, none redrawn (#178): `M3TimeField`, `M3PeriodSelector`, `M3Button`, `M3Icon`.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const INPUT_TIME_MEASURED = {
  width12: 328,
  width24: 264,
  height: 243,
  radius: 28,
  gap: 20,
  headerHeight: 40,
  bodyGap: 10,
  inputRow: 95,
  inputGap: 12,
  field: { width: 96, height: 95 },
  period: { width: 52, height: 72 },
  actionsHeight: 68,
  clockButton: 48,
  titleTracking: '0.5px'
};

export const INPUT_TIME_VARIANTS = ['12', '24'];

export function M3InputTimePicker({
  format = '12',
  hour = '07',
  minute = '00',
  pm = false,
  armed = 'hour',
  hourLabel = 'Hour',
  minuteLabel = 'Minute',
  title = 'Enter time',
  invalid = false,
  hourSupportingText,
  minuteSupportingText,
  cancelLabel = 'Cancel',
  confirmLabel = 'OK',
  onCancel,
  onConfirm,
  onSwitchToDial,
  onChange,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, ts = theme.typography, v = theme.vars.palette.m3;
  const m = INPUT_TIME_MEASURED;
  const is12 = format === '12';
  const auto = React.useId();
  const titleId = auto + '-title';
  const [active, setActive] = React.useState(armed);
  React.useEffect(() => { setActive(armed); }, [armed]);

  const set = (which) => (e) => {
    setActive(which);
    if (onChange) onChange(which === 'hour' ? { hour: e.target.value, minute, pm } : { hour, minute: e.target.value, pm });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-m3-input-time={format}
      style={{
        width: is12 ? m.width12 : m.width24,
        /* #189 — the file's height is a minimum, never a cap. */
        minHeight: m.height,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: m.gap,
        borderRadius: m.radius,
        backgroundColor: v.surfaceContainerHigh,
        color: v.onSurface,
        ...style
      }}
      {...rest}
    >
      <div style={{
        height: m.headerHeight, flexShrink: 0, alignSelf: 'stretch', boxSizing: 'border-box',
        display: 'flex', alignItems: 'flex-start', padding: sp[6]
      }}>
        <span id={titleId} style={{ ...ts.labelMedium, letterSpacing: m.titleTracking, color: v.onSurfaceVariant, whiteSpace: 'nowrap' }}>
          {title}
        </span>
      </div>

      <div data-m3-input-time-body="" style={{
        flexGrow: 1, alignSelf: 'stretch', boxSizing: 'border-box',
        display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: m.bodyGap
      }}>
        <div style={{
          minHeight: m.inputRow, alignSelf: 'stretch', boxSizing: 'border-box',
          display: 'flex', flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start',
          gap: m.inputGap, paddingInline: sp[6]
        }}>
          <div data-m3-time-inputs="" style={{ flexGrow: 1, display: 'flex', flexDirection: 'row', alignItems: 'flex-start' }}>
            <div data-m3-time-target="hour" style={{ width: m.field.width, flexShrink: 0 }}>
              <M3TimeField
                variant="input"
                selected={active === 'hour'}
                value={hour}
                label={hourLabel}
                format="00–23"
                invalid={invalid}
                supportingText={hourSupportingText}
                onChange={set('hour')}
              />
            </div>
            <span aria-hidden="true" style={{
              ...ts.displayLarge, color: v.onSurface, textAlign: 'center', flexGrow: 1, alignSelf: 'flex-start'
            }}>:</span>
            <div data-m3-time-target="minute" style={{ width: m.field.width, flexShrink: 0 }}>
              <M3TimeField
                variant="input"
                selected={active === 'minute'}
                value={minute}
                label={minuteLabel}
                format="00–59"
                supportingText={minuteSupportingText}
                onChange={set('minute')}
              />
            </div>
          </div>
          {is12 && (
            <M3PeriodSelector orientation="vertical" pm={pm} halfHeight={m.period.height / 2} style={{ width: m.period.width }} />
          )}
        </div>
      </div>

      <div data-m3-input-time-actions="" style={{
        height: m.actionsHeight, flexShrink: 0, alignSelf: 'stretch', boxSizing: 'border-box',
        display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingRight: sp[6], paddingBottom: sp[5], paddingLeft: sp[3]
      }}>
        <button
          type="button"
          aria-label="Switch to clock dial"
          title="Switch to clock dial"
          onClick={onSwitchToDial}
          style={{
            appearance: 'none', border: 'none', flexShrink: 0,
            width: m.clockButton, height: m.clockButton,
            display: 'grid', placeItems: 'center', padding: 0,
            borderRadius: theme.m3.shape.full, background: 'transparent',
            color: v.onSurfaceVariant, cursor: 'pointer'
          }}
        >
          <M3Icon name="Schedule" size={sp[6]} />
        </button>
        <div style={{ display: 'flex', flexDirection: 'row', gap: sp[2], alignItems: 'center' }}>
          <M3Button variant="text" size="sm" label={cancelLabel} onClick={onCancel} data-m3-action="cancel" />
          <M3Button variant="text" size="sm" label={confirmLabel} onClick={onConfirm} data-m3-action="confirm" />
        </div>
      </div>
    </div>
  );
}

export default M3InputTimePicker;
