import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3HourCell } from './M3HourCell.jsx';

/* M3HourListbox — the minimal semantic host an hour cell needs, and the reason its `role="option"`
   is valid rather than orphaned. Composition, NOT a variant family: 0 added to the count.

   `role="option"` is only meaningful inside a `listbox`, so shipping the cell without a host would be
   shipping invalid ARIA. This provides the smallest correct one: a labelled listbox, one tab stop,
   arrow keys moving the selection, Home/End to the ends.

   This is NOT the dial. The ring layout lives in `.Building Blocks/Clock face - 12/24 hour`, its own
   set, built in a later run — this host lays the cells out linearly on purpose, so nothing here
   pre-empts the dial's measured geometry. */
export function M3HourListbox({
  values = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'],
  selectedIndex = 3,
  label = 'Select hour',
  spoken = (v) => v + " o'clock",
  onSelect,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing;
  const [active, setActive] = React.useState(selectedIndex);
  const [chosen, setChosen] = React.useState(selectedIndex);

  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step) {
      e.preventDefault();
      setActive((i) => (i + step + values.length) % values.length);
      return;
    }
    if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    if (e.key === 'End') { e.preventDefault(); setActive(values.length - 1); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setChosen(active); if (onSelect) onSelect(values[active]); }
  };

  return (
    <div
      role="listbox"
      aria-label={label}
      data-m3-hour-listbox={label}
      onKeyDown={onKeyDown}
      style={{ display: 'flex', flexWrap: 'wrap', gap: sp[1], ...style }}
      {...rest}
    >
      {values.map((v, i) => (
        <M3HourCell
          key={v}
          value={v}
          label={spoken(v)}
          selected={i === chosen}
          tabbable={i === active}
          onSelect={() => { setActive(i); setChosen(i); if (onSelect) onSelect(v); }}
        />
      ))}
    </div>
  );
}

export default M3HourListbox;
