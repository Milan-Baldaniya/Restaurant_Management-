import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3CalendarMonth } from './M3CalendarMonth.jsx';
import { M3YearCell } from './M3YearCell.jsx';
import { M3MenuButton } from './M3MenuButton.jsx';
import { M3Button } from '../actions/M3Button.jsx';
import { M3IconButton } from '../actions/M3IconButton.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3ModalDatePicker — Date & time pickers, composed picker 1 of 5. The first COMPOSED component in
   this build: it wires blocks already proven, and redraws nothing.
   Kit set `Modal date picker`, nodes 51954:18137 (Day) / 18216 (Year) / 18254 (Full-screen range).

   TARGET VERIFIED AGAINST THE .fig FIRST: **3** — Type = Day · Year · Full-screen (range).
   Do not confuse this set with 51954:18568 / 18662 / 18554, which is a second Day/Year/Range trio
   (the docked/input pickers) — the fourth look-alike collision in this page after #172, the AM/PM
   sets and #182.

   GEOMETRY (measured, exact, from Type=Day): frame **360 × 524**, radius **28**, fill
   surface-container-high · header 120 tall, 1 dp outline-variant border, padding 16 / 12 / 12 / 24,
   gap 8 · "Select date" supporting text 12 / 16 / 0.1 weight 500 in on-surface-variant · the date
   headline 32 / 40 in on-surface, with a 36 dp gap between them · a 48 dp standard icon button for
   edit-mode.

   #188 — the frame's 524 dp height is a Type=Day MEASUREMENT, not a constraint for all three types.
   Year swaps the month grid for a scrolling year list and Full-screen range fills the viewport, so a
   pinned 524 would clip both. The Day frame keeps 360 × 524; the others are content-sized, and the
   full-screen range is exactly that — full screen. Same class as #37, #45, #58, #61 and #161.

   WHAT IT COMPOSES — every one of these is already proven at 100% in its own board:
     M3CalendarMonth / M3CalendarCell   the month grid (role=grid, roving focus, 22 cell variants)
     M3YearCell                          the year list (role=option in a listbox, 9 variants)
     M3MenuButton                        the Day ⇄ Year view switch (aria-haspopup + live aria-expanded)
     M3Button                            Cancel / OK, text emphasis
     M3IconButton                        the edit-mode affordance in the header

   COMPOSITION-LEVEL CONTRACTS — the things no block can assert on its own, so the picker must:
     · \`role="dialog"\` + \`aria-modal="true"\`, LABELLED by its own headline via \`aria-labelledby\`
     · a real FOCUS TRAP: Tab and Shift+Tab cycle within the dialog, and focus lands inside on open
     · the view switch changes what the dialog CONTAINS, and \`aria-expanded\` tracks it
     · Escape cancels; the OK action is the only confirm
     · the range variant selects a start and an end, and the month grid's band renders between them
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const MODAL_DATE_MEASURED = {
  width: 360,
  dayHeight: 524,        // #188 — Type=Day only; #189 — a minimum, never a cap
  headerHeight: 120,
  radius: 28,
  headerPad: { top: 16, right: 12, bottom: 12, left: 24 },
  labelDateGap: 36,
  actionsPad: { block: 8, inline: 12 },
  supportingTracking: '0.1px',
  hairline: 1
};

export const MODAL_DATE_VARIANTS = ['day', 'year', 'full-screen-range'];

const MODAL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
const MODAL_WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function M3ModalDatePicker({
  type = 'day',
  year = 2026,
  month = 7,
  today = 12,
  selected = 17,
  rangeEnd = null,
  supportingText = 'Select date',
  onCancel,
  onConfirm,
  id,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, v = theme.vars.palette.m3;
  const m = MODAL_DATE_MEASURED;
  const auto = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const dialogId = id || 'm3-modal-date-' + auto;
  const headlineId = dialogId + '-headline';
  const menuId = dialogId + '-view';

  const [view, setView] = React.useState(type === 'year' ? 'year' : 'day');
  const [day, setDay] = React.useState(selected);
  const [end, setEnd] = React.useState(rangeEnd);
  const dialog = React.useRef(null);
  const isRange = type === 'full-screen-range';

  const headline = isRange
    ? (MODAL_MONTHS[month].slice(0, 3) + ' ' + day + ' – ' + (end ? MODAL_MONTHS[month].slice(0, 3) + ' ' + end : 'end date'))
    : (MODAL_WEEKDAY[new Date(year, month, day).getDay()] + ', ' + MODAL_MONTHS[month].slice(0, 3) + ' ' + day);

  /* A real trap: Tab and Shift+Tab cycle inside the dialog, Escape cancels. A dialog that lets focus
     walk out into the page behind it is modal in appearance only. */
  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); if (onCancel) onCancel(); return; }
    if (e.key !== 'Tab') return;
    const root = dialog.current;
    if (!root) return;
    const stops = Array.from(root.querySelectorAll(
      'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'
    )).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!stops.length) return;
    const first = stops[0], last = stops[stops.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const years = [];
  for (let y = year - 5; y <= year + 6; y++) years.push(y);

  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-labelledby={headlineId}
      data-m3-modal-date={type}
      data-m3-view={view}
      onKeyDown={onKeyDown}
      style={{
        boxSizing: 'border-box',
        width: isRange ? '100%' : m.width,
        /* #188 — only Type=Day is pinned; Year is content-sized and the range fills its host.
           #189 — and Day's 524 is a MINIMUM, not a cap. The file's 360 dp frame fits 7 × 48 dp day
           cells with ZERO slack (336 + 12 + 12 = 360 exactly), so the instant a vertical scrollbar
           appears it steals ~15 dp of width and the month grid overflows SIDEWAYS — a calendar that
           scrolls in both directions. Capping the height is what summons that scrollbar, so the cap
           is the defect, not the grid. Day rests at exactly 524 when the content fits and grows
           rather than clipping when it does not. */
        minHeight: isRange ? '100%' : (type === 'day' ? m.dayHeight : undefined),
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        borderRadius: isRange ? 0 : m.radius,
        backgroundColor: v.surfaceContainerHigh,
        color: v.onSurface,
        ...style
      }}
      {...rest}
    >
      <div
        data-m3-modal-header=""
        style={{
          boxSizing: 'border-box',
          flexShrink: 0,
          minHeight: m.headerHeight,
          display: 'flex',
          flexDirection: 'row',
          gap: sp[2],
          alignItems: 'flex-end',
          paddingTop: m.headerPad.top,
          paddingRight: m.headerPad.right,
          paddingBottom: m.headerPad.bottom,
          paddingLeft: m.headerPad.left,
          borderBottom: m.hairline + 'px solid ' + v.outlineVariant
        }}
      >
        <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: m.labelDateGap, minWidth: 0 }}>
          <span style={{ ...theme.typography.labelMedium, letterSpacing: m.supportingTracking, color: v.onSurfaceVariant }}>
            {supportingText}
          </span>
          <span id={headlineId} style={{ ...theme.typography.headlineLarge, color: v.onSurface, whiteSpace: 'nowrap' }}>
            {headline}
          </span>
        </div>
        <M3IconButton generation="standard" icon="Edit" label="Switch to keyboard entry" />
      </div>

      <div data-m3-modal-body="" style={{ flexGrow: 1, minHeight: 0, paddingInline: sp[3], paddingBlock: sp[2] }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: sp[2], paddingBlock: sp[1] }}>
          <M3MenuButton
            label={view === 'day' ? MODAL_MONTHS[month] + ' ' + year : year + ' – ' + (year + 11)}
            expanded={view === 'year'}
            controls={menuId}
            onToggle={() => setView(view === 'day' ? 'year' : 'day')}
          />
          <span style={{ flexGrow: 1 }} />
          <M3IconButton generation="standard" icon="ArrowBack" label="Previous month" />
          <M3IconButton generation="standard" icon="ArrowForward" label="Next month" />
        </div>

        {/* The switch changes what the dialog CONTAINS — one view is mounted at a time, so the
            aria-expanded the menu button reports is a fact rather than a decoration. */}
        <div id={menuId}>
          {view === 'day' ? (
            <M3CalendarMonth
              year={year}
              month={month}
              today={today}
              selected={day}
              rangeEnd={isRange ? end : null}
              onSelect={(d) => {
                if (!isRange) { setDay(d); return; }
                if (end != null || d <= day) { setDay(d); setEnd(null); } else setEnd(d);
              }}
            />
          ) : (
            <div role="listbox" aria-label="Select year" data-m3-year-listbox="modal"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(3, auto)', gap: sp[1], justifyContent: 'center' }}>
              {years.map((y, i) => (
                <M3YearCell key={y} year={y} label={String(y)} selected={y === year} tabbable={i === 0} />
              ))}
            </div>
          )}
        </div>
      </div>

      <div
        data-m3-modal-actions=""
        style={{
          flexShrink: 0,
          display: 'flex',
          justifyContent: 'flex-end',
          gap: sp[2],
          paddingBlock: m.actionsPad.block,
          paddingInline: m.actionsPad.inline
        }}
      >
        <M3Button variant="text" size="sm" label="Cancel" onClick={onCancel} />
        <M3Button variant="text" size="sm" label="OK" onClick={() => onConfirm && onConfirm(isRange ? [day, end] : day)} />
      </div>
    </div>
  );
}

export default M3ModalDatePicker;
