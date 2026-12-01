import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3Button } from '../actions/M3Button.jsx';
import { M3HourCell } from './M3HourCell.jsx';
import { M3HourLine, hourLineDegrees, HOUR_LINE_MEASURED } from './M3HourLine.jsx';
import { M3TimeField } from './M3TimeField.jsx';
import { M3PeriodSelector } from './M3PeriodSelector.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3DialTimePicker — Date & time pickers, composed picker 4 of 5: the DIAL time picker.
   Kit set: `Format=12 hour, Orientation=Vertical` 52949:27917 · `…Horizontal` 27985 · and the two
   24-hour bodies. TARGET VERIFIED AGAINST THE .fig FIRST: **4** (Format 12/24 × Orientation V/H).

   GEOMETRY (measured, exact)
     vertical     328 × 520 · radius 28 · surface-container-high · column, gap 20, centred
     horizontal   572 × 384 · same radius and fill
     header       40 tall · padding 24 · "Select time" 12 / 16 tracking 0.5 weight 500 on-surface-variant
     vertical body   column, gap 36, padding 0 / 24 — an 80 dp input row then the 256 dp dial
     horizontal body row, gap 52, padding 0 / 24, centred — a 216 dp input column
                     (gap 16, padding 72 / 0 / 50 / 0) beside the same 256 dp dial
     inputs       hour 96 × 80 · separator ":" at 57 / 64 · minute 96 × 80 · group 216 wide
     period       vertical 52 × 80 beside the inputs · horizontal 216 below them · **12-hour only**
     actions      68 tall · vertical padding 0 / 24 / 20 / 12, horizontal 20 / 24 / 20 / 12 ·
                  a 48 × 48 keyboard-entry button, then Cancel 76 × 48 and OK 51 × 48 in a 135 dp group

   #197 — THE INPUT PAIR IS A RADIOGROUP, NOT TWO TEXT BOXES. The hour and minute fields do not both
   accept typing here: exactly one is ARMED, and the dial edits whichever that is. Modelled as
   `role="radiogroup"` over two radios, so "hour, selected" is announced and arrow keys switch which
   field the dial drives. (The keyboard-entry button swaps to the input time picker, which IS a pair
   of text boxes — that is composed picker 5, and the distinction is the whole point of the button.)

   #198 — THE DIAL IS A LISTBOX OF HOURS, AND THE HAND IS PRESENTATIONAL. `M3HourLine` already ships
   `aria-hidden` + `role="presentation"` because the selected CELL conveys the hour (#185's ruling).
   The 24-hour dial mounts both of the hour line's rings: 1–12 outer, 13–24 inner, at the file's own
   104 / 74.303 lengths — the two-ring geometry #185 established, reused rather than re-derived.

   #199 — THE PERIOD SELECTOR EXISTS ONLY IN THE 12-HOUR BODIES. A 24-hour dial with an AM/PM control
   would be a contradiction, and the file agrees: neither 24-hour body instances it. Not a hidden
   variant — an absent one.

   Blocks reused, none redrawn (#178): `M3HourCell`, `M3HourLine`, `M3TimeField`, `M3PeriodSelector`,
   `M3Button`, `M3Icon`.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const DIAL_MEASURED = {
  vertical: { width: 328, height: 520, gap: 20, bodyGap: 36 },
  horizontal: { width: 572, height: 384, bodyGap: 52, inputGap: 16, inputPadTop: 72, inputPadBottom: 50 },
  radius: 28,
  headerHeight: 40,
  inputRow: 80,
  field: { width: 96, height: 80 },
  inputGroup: 216,
  separator: { size: 57, line: 64 },
  periodVertical: { width: 52, height: 80 },
  dial: 256,
  outerRing: 102,        // #203 — measured cell-centre radii, distinct from the hand's lengths
  innerRing: 74,
  actionsHeight: 68,
  keyboardButton: 48,
  cancelWidth: 76,
  okWidth: 51,
  titleTracking: '0.5px'
};

export const DIAL_VARIANTS = [
  ['12', 'vertical'], ['12', 'horizontal'], ['24', 'vertical'], ['24', 'horizontal']
];

/* The dial: a listbox of hour cells laid on the file's ring, with the hand beneath them. */
function ClockFace({ format, hour, onPick }) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, v = theme.vars.palette.m3;
  const m = DIAL_MEASURED;
  const R = m.dial / 2;

  /* #202 — THE ANGLE INDEX IS NOT THE HOUR NUMBER. `hourLineDegrees` is the hour line's own table,
     and `hourLineDegrees(3)` is 0° — LineAngle 3 points NORTH, not at 3 o'clock. Reading the index as
     an hour rotated the entire face by −90°: hour 3 sat at the top, 12 at the left, on every dial in
     every mode, while 30 checks passed. So the bearing is now computed from the HOUR (30° per hour,
     12 at the top) and the hand's index is looked UP in that table by matching bearing — one
     definition of where an hour sits, without assuming the two numbering schemes agree.

     #203 — the cell rings are the FILE's 102 and 74 (measured from ClockFace24: cell centres at
     (128, 26) and (128, 54) against a 128 centre). They are NOT the hand's 104 / 74.303 lengths — the
     hand deliberately reaches slightly past the cell it points at. */
  const rings = format === '24'
    ? [{ from: 1, to: 12, radius: DIAL_MEASURED.outerRing }, { from: 13, to: 24, radius: DIAL_MEASURED.innerRing }]
    : [{ from: 1, to: 12, radius: DIAL_MEASURED.outerRing }];

  const bearingForHour = (h) => (30 * (h % 12) + 360) % 360;
  /* Which LineAngle points at this bearing, on this ring. Searched, not assumed. */
  const angleIndexFor = (bearing, from, to) => {
    for (let i = from; i <= to; i++) {
      if (Math.abs(((hourLineDegrees(i) % 360) + 360) % 360 - bearing) < 0.5) return i;
    }
    return from;
  };

  const cells = [];
  rings.forEach((ring) => {
    for (let h = ring.from; h <= ring.to; h++) {
      const bearing = bearingForHour(h);
      const rad = bearing * Math.PI / 180;
      const label = h === 24 ? '00' : String(h).padStart(2, '0');
      const spoken = h === 24 ? 'midnight' : (h > 12 ? h + ' hundred hours' : h + " o'clock");
      cells.push({
        hour: h,
        angle: angleIndexFor(bearing, ring.from, ring.to),
        label,
        spoken,
        /* Compass placement: bearing 0 is straight up, and clockwise from there. */
        x: R + ring.radius * Math.sin(rad),
        y: R - ring.radius * Math.cos(rad)
      });
    }
  });

  const selectedCell = cells.find((c) => c.label === hour);
  const selectedAngle = selectedCell ? selectedCell.angle : angleIndexFor(0, 1, 12);

  return (
    <div
      role="listbox"
      aria-label={format === '24' ? 'Hour, 24-hour clock' : 'Hour'}
      data-m3-dial={format}
      style={{
        position: 'relative',
        width: m.dial,
        height: m.dial,
        flexShrink: 0,
        borderRadius: theme.m3.shape.full,
        backgroundColor: v.surfaceContainerHighest
      }}
    >
      <M3HourLine angle={selectedAngle} style={{ position: 'absolute', left: '50%', top: '50%' }} />
      {/* The centre pin — the file draws it as part of the clock face, not as a cell. */}
      <span aria-hidden="true" style={{
        position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
        width: sp[2], height: sp[2], borderRadius: theme.m3.shape.full, backgroundColor: v.primary
      }} />
      {cells.map((c) => (
        <div key={c.angle} style={{ position: 'absolute', left: c.x, top: c.y, transform: 'translate(-50%, -50%)' }}>
          <M3HourCell
            value={c.label}
            label={c.spoken}
            selected={c.label === hour}
            tabbable={c.label === hour}
            onSelect={() => onPick && onPick(c.label)}
          />
        </div>
      ))}
    </div>
  );
}

export function M3DialTimePicker({
  format = '12',
  orientation = 'vertical',
  hour = '07',
  minute = '00',
  pm = false,
  armed = 'hour',
  title = 'Select time',
  cancelLabel = 'Cancel',
  confirmLabel = 'OK',
  onCancel,
  onConfirm,
  onSwitchToKeyboard,
  onChange,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, ts = theme.typography, v = theme.vars.palette.m3;
  const m = DIAL_MEASURED;
  const isVertical = orientation === 'vertical';
  const shell = isVertical ? m.vertical : m.horizontal;
  const auto = React.useId();
  const titleId = auto + '-title';
  const groupId = auto + '-group';
  const [active, setActive] = React.useState(armed);
  React.useEffect(() => { setActive(armed); }, [armed]);

  /* #197 — one of the two fields is armed; arrows move the arming, they do not type. */
  const onFieldKeyDown = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key) < 0) return;
    e.preventDefault();
    setActive((a) => (a === 'hour' ? 'minute' : 'hour'));
  };

  const field = (which, value) => (
    <div
      role="radio"
      aria-checked={active === which}
      aria-label={(which === 'hour' ? 'Hour, ' : 'Minute, ') + value}
      tabIndex={active === which ? 0 : -1}
      data-m3-time-target={which}
      data-m3-selected={String(active === which)}
      onClick={() => setActive(which)}
      style={{ width: m.field.width, height: m.field.height, flexShrink: 0, cursor: 'pointer' }}
    >
      <M3TimeField variant="display" selected={active === which} value={value} label={which === 'hour' ? 'Hour' : 'Minute'} style={{ width: '100%', height: '100%' }} />
    </div>
  );

  const inputs = (
    <div
      role="radiogroup"
      aria-labelledby={groupId}
      data-m3-time-inputs=""
      onKeyDown={onFieldKeyDown}
      style={{ width: m.inputGroup, height: m.inputRow, flexShrink: 0, display: 'flex', flexDirection: 'row', alignItems: 'flex-start' }}
    >
      {field('hour', hour)}
      <span aria-hidden="true" style={{
        ...ts.displayLarge, fontSize: m.separator.size, lineHeight: m.separator.line + 'px',
        color: v.onSurface, textAlign: 'center', flexGrow: 1
      }}>:</span>
      {field('minute', minute)}
    </div>
  );

  const dial = <ClockFace format={format} hour={hour} onPick={(h) => onChange && onChange({ hour: h, minute, pm })} />;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-m3-dial-time={format + '-' + orientation}
      style={{
        width: shell.width,
        /* #189 — the file's height is a minimum, never a cap. */
        minHeight: shell.height,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: isVertical ? 'center' : 'flex-start',
        gap: isVertical ? m.vertical.gap : 0,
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
      <span id={groupId} style={{
        position: 'absolute', width: 1, height: 1, overflow: 'hidden',
        clip: 'rect(0 0 0 0)', clipPath: 'inset(50%)', whiteSpace: 'nowrap'
      }}>Which field the dial sets</span>

      {isVertical ? (
        <div data-m3-dial-body="vertical" style={{
          flexGrow: 1, alignSelf: 'stretch', boxSizing: 'border-box',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          gap: m.vertical.bodyGap, paddingInline: sp[6]
        }}>
          <div style={{ height: m.inputRow, alignSelf: 'stretch', display: 'flex', flexDirection: 'row', gap: sp[3], alignItems: 'flex-start' }}>
            {inputs}
            {format === '12' && (
              <M3PeriodSelector orientation="vertical" pm={pm} style={{ width: m.periodVertical.width, height: m.periodVertical.height }} />
            )}
          </div>
          {dial}
        </div>
      ) : (
        <div data-m3-dial-body="horizontal" style={{
          flexGrow: 1, alignSelf: 'stretch', boxSizing: 'border-box',
          display: 'flex', flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
          gap: m.horizontal.bodyGap, paddingInline: sp[6]
        }}>
          <div style={{
            width: m.inputGroup, flexShrink: 0, boxSizing: 'border-box',
            display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: m.horizontal.inputGap,
            paddingTop: m.horizontal.inputPadTop, paddingBottom: m.horizontal.inputPadBottom
          }}>
            {inputs}
            {format === '12' && <M3PeriodSelector orientation="horizontal" pm={pm} />}
          </div>
          {dial}
        </div>
      )}

      <div data-m3-dial-actions="" style={{
        height: m.actionsHeight, flexShrink: 0, alignSelf: 'stretch', boxSizing: 'border-box',
        display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingTop: isVertical ? 0 : sp[5], paddingRight: sp[6], paddingBottom: sp[5], paddingLeft: sp[3]
      }}>
        <button
          type="button"
          aria-label="Switch to keyboard entry"
          title="Switch to keyboard entry"
          onClick={onSwitchToKeyboard}
          style={{
            appearance: 'none', border: 'none', flexShrink: 0,
            width: m.keyboardButton, height: m.keyboardButton,
            display: 'grid', placeItems: 'center', padding: 0,
            borderRadius: theme.m3.shape.full, background: 'transparent',
            color: v.onSurfaceVariant, cursor: 'pointer'
          }}
        >
          <M3Icon name="KeyboardFilled" size={sp[6]} />
        </button>
        <div style={{ display: 'flex', flexDirection: 'row', gap: sp[2], alignItems: 'flex-start' }}>
          <M3Button variant="text" size="sm" label={cancelLabel} onClick={onCancel} data-m3-action="cancel" />
          <M3Button variant="text" size="sm" label={confirmLabel} onClick={onConfirm} data-m3-action="confirm" />
        </div>
      </div>
    </div>
  );
}

export default M3DialTimePicker;
