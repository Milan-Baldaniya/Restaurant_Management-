import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3Button } from '../actions/M3Button.jsx';
import { M3DateTextField } from './M3DateTextField.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3InputDatePicker — Date & time pickers, composed picker 2 of 5: the KEYBOARD-ENTRY date picker.
   Kit set: `Type=Single input` (51954:18541) · `Type=Range` (51954:18554).

   TARGET VERIFIED AGAINST THE .fig FIRST: **2**. Confirms the seed's |2|.

   #191 — A LOOK-ALIKE RUN, AND THE NODE IDS ARE THE TRAP. Five `Type=` symbols sit in one unbroken
   id run — Single input 18541, Range 18554, Day 18568, Month 18648, Year 18662 — which reads as one
   five-variant set. It is not. The first two are 328 × 278 with a 28 dp corner and a text field where
   the calendar goes; the last three are 360 × 551 around a 360 × 460 card with a 16 dp corner, and
   they are the DOCKED picker (composed picker 3, target 3). Contiguous ids and a shared axis NAME are
   not evidence of one set; frame geometry is. Fourth instance of the look-alike pattern after #172,
   #182 and the AM/PM pair — and the first where node adjacency was the misleading signal.

   GEOMETRY (measured, exact, identical across both variants unless noted)
     frame        328 × 278 · radius 28 · surface-container-high
     header       128 tall · 1 dp outline-variant on ALL FOUR sides · padding 16 / 12 / 8 / 24 · gap 36
                  "Select date" 12 / 16 tracking 0.1 weight 500 on-surface-variant
                  headline row 48 tall, gap 8 single / **gap 1 range**, headline 32 / 40 on-surface
                  ("Enter date" single · "Enter dates" range), trailing 52 × 48 standard icon button
                  carrying the kit's `Today` glyph
     date row     90 tall · padding 18 / 24 / 16 / 24
                  single: column, gap 10, ONE field stretched
                  range:  row,    gap 12, TWO fields, each flex-grow 1 — start focused, end enabled
     actions      60 tall · padding 4 / 12 / 8 / 12 · space-between
                  optional Clear 95 × 48 (the file ships it HIDDEN by default) · Cancel 76 × 48 ·
                  OK 51 × 48, gap 8

   The 328 dp frame has no calendar in it, so the zero-slack overflow that #189 fixed cannot arise
   here — but the same rule applies and G6 asserts it: nothing inside this dialog scrolls either way.

   SEMANTICS. It is a dialog like the modal picker (role=dialog + aria-modal, labelled by its own
   headline, focus cycling inside it), and its content is a FORM: real `input`s with associated
   labels, the accepted format announced through aria-describedby before anything goes wrong, and
   errors carried by aria-invalid + supporting text rather than by colour (#147). The range's two
   fields are one group with a shared accessible name so "Date" and "End date" are not announced as
   two unrelated boxes.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const INPUT_DATE_MEASURED = {
  width: 328,
  height: 278,
  radius: 28,
  headerHeight: 128,
  headerPad: { top: 16, right: 12, bottom: 8, left: 24 },
  headerGap: 36,
  headlineRow: 48,
  headlineGapSingle: 8,
  headlineGapRange: 1,
  iconButton: { width: 52, height: 48 },
  dateRowHeight: 90,
  dateRowPad: { top: 18, right: 24, bottom: 16, left: 24 },
  dateGapSingle: 10,
  dateGapRange: 12,
  actionsHeight: 60,
  actionsPad: { top: 4, right: 12, bottom: 8, left: 12 },
  clearWidth: 95,
  cancelWidth: 76,
  okWidth: 51,
  supportTracking: '0.1px'
};

export const INPUT_DATE_VARIANTS = ['single', 'range'];

export function M3InputDatePicker({
  type = 'single',
  supporting = 'Select date',
  headline,
  startValue = '',
  endValue = '',
  startLabel = 'Date',
  endLabel = 'End date',
  format = 'mm/dd/yyyy',
  startSupportingText = 'Supporting text',
  endSupportingText = 'Supporting text',
  invalid = false,
  showClear = false,
  clearLabel = 'Clear',
  cancelLabel = 'Cancel',
  confirmLabel = 'OK',
  onCancel,
  onConfirm,
  onClear,
  onSwitchToCalendar,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, ts = theme.typography, v = theme.vars.palette.m3;
  const m = INPUT_DATE_MEASURED;
  const isRange = type === 'range';
  const auto = React.useId();
  const headId = auto + '-headline';
  const groupId = auto + '-group';
  const text = headline != null ? headline : (isRange ? 'Enter dates' : 'Enter date');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headId}
      data-m3-input-date={type}
      style={{
        width: m.width,
        /* #189 as a standing rule: the file's height is a minimum, never a cap. */
        minHeight: m.height,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: m.radius,
        backgroundColor: v.surfaceContainerHigh,
        color: v.onSurface,
        ...style
      }}
      {...rest}
    >
      <div data-m3-input-date-header="" style={{
        boxSizing: 'border-box',
        flexShrink: 0,
        minHeight: m.headerHeight,
        display: 'flex',
        flexDirection: 'column',
        gap: m.headerGap,
        paddingTop: m.headerPad.top,
        paddingRight: m.headerPad.right,
        paddingBottom: m.headerPad.bottom,
        paddingLeft: m.headerPad.left,
        border: '1px solid ' + v.outlineVariant
      }}>
        <span style={{ ...ts.labelMedium, letterSpacing: m.supportTracking, color: v.onSurfaceVariant }}>
          {supporting}
        </span>
        <div style={{
          minHeight: m.headlineRow,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: isRange ? m.headlineGapRange : m.headlineGapSingle
        }}>
          <span id={headId} style={{ ...ts.headlineLarge, flexGrow: 1, minWidth: 0, color: v.onSurface, whiteSpace: 'nowrap' }}>
            {text}
          </span>
          <button
            type="button"
            aria-label="Switch to calendar input"
            title="Switch to calendar input"
            onClick={onSwitchToCalendar}
            style={{
              appearance: 'none',
              border: 'none',
              flexShrink: 0,
              width: m.iconButton.width,
              height: m.iconButton.height,
              display: 'grid',
              placeItems: 'center',
              padding: 0,
              borderRadius: theme.m3.shape.full,
              background: 'transparent',
              color: v.onSurfaceVariant,
              cursor: 'pointer'
            }}
          >
            <M3Icon name="Today" size={sp[6]} />
          </button>
        </div>
      </div>

      <div
        role={isRange ? 'group' : undefined}
        aria-labelledby={isRange ? groupId : undefined}
        data-m3-input-date-fields={type}
        style={{
          boxSizing: 'border-box',
          flexShrink: 0,
          minHeight: m.dateRowHeight,
          display: 'flex',
          flexDirection: isRange ? 'row' : 'column',
          alignItems: isRange ? 'flex-start' : 'center',
          gap: isRange ? m.dateGapRange : m.dateGapSingle,
          paddingTop: m.dateRowPad.top,
          paddingRight: m.dateRowPad.right,
          paddingBottom: m.dateRowPad.bottom,
          paddingLeft: m.dateRowPad.left
        }}
      >
        {isRange && (
          <span id={groupId} style={{
            position: 'absolute', width: 1, height: 1, overflow: 'hidden',
            clip: 'rect(0 0 0 0)', clipPath: 'inset(50%)', whiteSpace: 'nowrap'
          }}>Date range</span>
        )}
        <M3DateTextField
          label={startLabel}
          value={startValue}
          placeholder={format}
          supportingText={startSupportingText}
          state="focused"
          invalid={invalid}
          style={isRange ? { flexGrow: 1, flexBasis: 0 } : { alignSelf: 'stretch' }}
        />
        {isRange && (
          <M3DateTextField
            label={endLabel}
            value={endValue}
            placeholder={format}
            supportingText={endSupportingText}
            state="enabled"
            style={{ flexGrow: 1, flexBasis: 0 }}
          />
        )}
      </div>

      <div data-m3-input-date-actions="" style={{
        boxSizing: 'border-box',
        flexShrink: 0,
        minHeight: m.actionsHeight,
        display: 'flex',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        paddingTop: m.actionsPad.top,
        paddingRight: m.actionsPad.right,
        paddingBottom: m.actionsPad.bottom,
        paddingLeft: m.actionsPad.left
      }}>
        {showClear
          ? <M3Button variant="text" size="sm" label={clearLabel} onClick={onClear} data-m3-action="clear" />
          : <span />}
        <div style={{ display: 'flex', flexDirection: 'row', gap: sp[2], justifyContent: 'flex-end', alignItems: 'flex-end' }}>
          <M3Button variant="text" size="sm" label={cancelLabel} onClick={onCancel} data-m3-action="cancel" />
          <M3Button variant="text" size="sm" label={confirmLabel} onClick={onConfirm} data-m3-action="confirm" />
        </div>
      </div>
    </div>
  );
}

export default M3InputDatePicker;
