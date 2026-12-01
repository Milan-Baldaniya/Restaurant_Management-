import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3YearCell } from './M3YearCell.jsx';

/* M3YearListbox — the semantic host the year cell's `role="option"` needs. Composition, 0 variants.
   The year picker in the file is a 3-column grid of these cells inside the modal date picker; that
   modal is its own set, built later, so this host provides only the listbox semantics and the column
   count, not the modal's measured chrome. */
export function M3YearListbox({
  from = 2021,
  to = 2032,
  selected = 2025,
  disabledYears = [],
  columns = 3,
  label = 'Select year',
  onSelect,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing;
  const years = [];
  for (let y = from; y <= to; y++) years.push(y);
  const [active, setActive] = React.useState(years.indexOf(selected) < 0 ? 0 : years.indexOf(selected));
  const [chosen, setChosen] = React.useState(selected);

  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[e.key];
    if (step) {
      e.preventDefault();
      setActive((i) => Math.min(years.length - 1, Math.max(0, i + step)));
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const y = years[active];
      if (disabledYears.indexOf(y) < 0) { setChosen(y); if (onSelect) onSelect(y); }
    }
  };

  return (
    <div
      role="listbox"
      aria-label={label}
      data-m3-year-listbox={label}
      onKeyDown={onKeyDown}
      style={{ display: 'grid', gridTemplateColumns: 'repeat(' + columns + ', auto)', gap: sp[1], ...style }}
      {...rest}
    >
      {years.map((y, i) => (
        <M3YearCell
          key={y}
          year={y}
          label={String(y)}
          selected={y === chosen}
          state={disabledYears.indexOf(y) >= 0 ? 'disabled' : 'enabled'}
          tabbable={i === active}
          onSelect={() => { setActive(i); setChosen(y); if (onSelect) onSelect(y); }}
        />
      ))}
    </div>
  );
}

export default M3YearListbox;
