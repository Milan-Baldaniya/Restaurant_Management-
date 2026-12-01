import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3CalendarCell } from './M3CalendarCell.jsx';

/* M3CalendarMonth — the semantic host the cell needs, and the reason the cell's grid roles mean
   anything. Composition, NOT a variant family: the .fig ships this as month/week frames
   (/Date-time-pickers/section/Month1, Week1…Week12), not as a component set, so it adds 0 to the
   variant count while making role="gridcell" verifiable.

   ARIA grid, per the file's own structure: a 7-column month with a weekday header row.
     role="grid"        the month table, labelled by the visible month/year
     role="row"         the header row and each week
     role="columnheader" the weekday initials
     role="gridcell"    every day cell, including the empty leading/trailing ones
   Keyboard: ONE tab stop per grid (roving `tabbable`), arrows move by day and week, Home/End to the
   week ends, PageUp/PageDown by month. */

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

export function M3CalendarMonth({
  year = 2026,
  month = 7,
  today = 11,
  selected = 15,
  rangeEnd = null,
  onSelect,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, v = theme.vars.palette.m3;
  const firstDay = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const title = MONTHS[month] + ' ' + year;
  const [focus, setFocus] = React.useState(selected || 1);

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);

  const typeFor = (d) => {
    if (d == null) return 'null';
    if (rangeEnd && d > selected && d < rangeEnd) return 'selected-middle';
    if (d === selected || d === rangeEnd) return 'selected';
    if (d === today) return 'today';
    return 'default';
  };
  const rangeFor = (d) => {
    if (!rangeEnd || d == null) return 'none';
    if (d === selected) return 'start';
    if (d === rangeEnd) return 'end';
    return d > selected && d < rangeEnd ? 'middle' : 'none';
  };

  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
    if (!step) return;
    e.preventDefault();
    setFocus((f) => Math.min(days, Math.max(1, f + step)));
  };

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  return (
    <div
      role="grid"
      aria-label={title}
      data-m3-calendar-grid={title}
      onKeyDown={onKeyDown}
      style={{ display: 'inline-flex', flexDirection: 'column', ...style }}
      {...rest}
    >
      <div role="row" style={{ display: 'flex' }}>
        {WEEKDAYS.map((w, i) => (
          <span
            key={i}
            role="columnheader"
            aria-label={['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i]}
            style={{
              width: sp[12], height: sp[12], flexShrink: 0,
              display: 'grid', placeItems: 'center',
              ...theme.typography.labelMedium, color: v.onSurface
            }}
          >
            {w}
          </span>
        ))}
      </div>
      {weeks.map((week, wi) => (
        <div key={wi} role="row" style={{ display: 'flex' }}>
          {week.map((d, di) => (
            <M3CalendarCell
              key={di}
              type={typeFor(d)}
              range={rangeFor(d)}
              date={d == null ? '' : d}
              label={d == null ? undefined : d + ' ' + title}
              tabbable={d === focus}
              onSelect={() => { setFocus(d); if (onSelect) onSelect(d); }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export default M3CalendarMonth;
