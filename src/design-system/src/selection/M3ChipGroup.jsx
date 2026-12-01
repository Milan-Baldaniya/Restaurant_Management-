import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3FilterChip } from './M3FilterChip.jsx';
import { M3SuggestionChip } from './M3SuggestionChip.jsx';
import { M3AssistiveChip } from './M3AssistiveChip.jsx';
import { M3InputChip } from './M3InputChip.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3ChipGroup — Chips set 5 of 5, and the component that CLOSES the family.
   Kit sets, verified in the .fig before building: `Type=<4> , Layout=<2>` — 8 symbols
   (nodes 57376:5530 · 57377:5752 and siblings). Seed target agreed.

   It COMPOSES the four chip components already built. Nothing about a chip is re-implemented here;
   this file owns only what a group owns — flow, scroll, roles and keyboard.

   Measured (both layouts, 9 chips, frame 360):
     single row - scrollable   360 × 48 · flex row · gap 8 · padding 8 0 · nowrap · overflow hidden
     multiple rows - overflow  360 × 96 · flex row · gap 16 8 (row/column) · padding 8 0 · wrap
   The file's vertical padding and row gap live INSIDE our chips' 48 dp target boxes — see the
   comment on `rowGap` below. The rendered heights still measure 48 and 96.
   Width 360 and the fixed heights are the FRAME, not the component (#58 class): the group is fluid,
   the single row scrolls, the wrap layout grows. `CHIP_GROUP_MEASURED` records the file's numbers so
   the proof can assert we reproduce them at 360.

   Semantics by type — a group's role is a claim about what its children ARE:
     filter · suggestion   multi-select set of toggles → role="group", children keep aria-pressed
     input                 list of removable values    → role="list" + listitem per chip
     assistive             set of actions              → role="group", no toggle state anywhere
   `aria-multiselectable` is deliberately NOT used: it is only valid on listbox/tree/grid, and these
   children are buttons, not options. Inventing it would be #148 in a new costume — an ARIA claim the
   markup cannot honour. The multi-select fact is carried by `data-m3-group-select` for the audit.

   Keyboard: ONE tab stop per group (roving tabindex over the chip bodies), arrows to move, Home/End
   to jump. In an input group the active chip's remove button is tabbable too, so Tab reaches the ×
   of the chip you are on and Escape-free removal stays possible without a mouse (#160 preserved).
   Roving is applied to the rendered DOM rather than threaded through every chip's props: the four
   chip components already emit `data-m3-chip`, and a group should not need each child to opt in.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const CHIP_GROUP_MEASURED = {
  frameWidth: 360, singleHeight: 48, multipleHeight: 96,
  columnGap: 8, rowGap: 16, padBlock: 8
};

const GROUP_ROLE = { filter: 'group', suggestion: 'group', assistive: 'group', input: 'list' };
const SELECT_MODE = { filter: 'multiple', suggestion: 'multiple', assistive: 'none', input: 'none' };

export function M3ChipGroup({
  type = 'filter',
  layout = 'single',
  items = [],
  selected = [],
  label = 'Chips',
  onToggle,
  onRemove,
  chipStyle,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing;
  const ref = React.useRef(null);
  const [active, setActive] = React.useState(0);
  const wrap = layout === 'multiple';
  const isList = GROUP_ROLE[type] === 'list';

  /* Roving tabindex, applied to whatever the chips actually rendered. Re-runs when the active index
     or the item set changes, so a removed chip cannot leave the group without a tab stop. */
  React.useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const bodies = Array.from(root.querySelectorAll('[data-m3-chip]'));
    bodies.forEach((node, i) => { node.tabIndex = i === active ? 0 : -1; });
    Array.from(root.querySelectorAll('[data-m3-chip-remove]')).forEach((node, i) => {
      node.tabIndex = i === active ? 0 : -1;
    });
  }, [active, items.length, type, layout]);

  const move = (delta) => {
    const root = ref.current;
    if (!root) return;
    const bodies = Array.from(root.querySelectorAll('[data-m3-chip]'));
    if (!bodies.length) return;
    const next = (active + delta + bodies.length) % bodies.length;
    setActive(next);
    bodies[next].focus();
  };

  const onKeyDown = (e) => {
    const forward = wrap ? ['ArrowRight', 'ArrowDown'] : ['ArrowRight'];
    const back = wrap ? ['ArrowLeft', 'ArrowUp'] : ['ArrowLeft'];
    if (forward.indexOf(e.key) >= 0) { e.preventDefault(); move(1); }
    else if (back.indexOf(e.key) >= 0) { e.preventDefault(); move(-1); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); move(-active); }
    else if (e.key === 'End') { e.preventDefault(); move(items.length - 1 - active); }
  };

  const renderChip = (item, i) => {
    const isOn = selected.indexOf(i) >= 0;
    const common = { key: i, label: item.label, onClick: () => onToggle && onToggle(i) };
    if (type === 'filter') {
      return <M3FilterChip {...common} chipStyle={chipStyle || 'elevated'} selected={isOn}
        configuration={item.icon ? 'label-icon' : 'label-only'} icon={item.icon} />;
    }
    if (type === 'suggestion') {
      return <M3SuggestionChip {...common} chipStyle={chipStyle || 'elevated'} selected={isOn}
        showIcon={!!item.icon} icon={item.icon} />;
    }
    if (type === 'assistive') {
      return <M3AssistiveChip {...common} chipStyle={chipStyle || 'elevated'}
        configuration={item.icon ? 'icon' : 'label-only'} icon={item.icon} />;
    }
    return <M3InputChip {...common} value={item.label} selected={isOn}
      configuration={item.avatar ? 'avatar' : item.icon ? 'leading-icon' : 'label-only'}
      icon={item.icon} onRemove={() => onRemove && onRemove(i)} />;
  };

  return (
    <div
      ref={ref}
      role={GROUP_ROLE[type]}
      aria-label={label}
      onKeyDown={onKeyDown}
      data-m3-chip-group={type}
      data-m3-layout={layout}
      data-m3-group-select={SELECT_MODE[type]}
      style={{
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: wrap ? 'wrap' : 'nowrap',
        columnGap: sp[2],
        /* The file draws 8 dp frame padding and a 16 dp row gap around 32 dp chips. Our chips carry
           their own 48 dp target box (#68), which already contributes 8 dp above and below each
           chip — so re-applying the file's padding and row gap would double it and render a 74 dp
           row where the kit draws 48. Both are set to 0 and the file's geometry falls out exactly:
           single row 48, wrapped rows 96, with 16 dp of visible space between rows. Fourth
           Figma-to-CSS construct needing translation rather than copying, after #38, the segmented
           `gap: -1` and #138's pill radius. */
        rowGap: 0,
        paddingBlock: 0,
        paddingInline: 0,
        /* Single row scrolls rather than clipping — the kit's `overflow: hidden` is a frame
           artifact, and a row of filters you cannot reach is not a design. */
        overflowX: wrap ? 'visible' : 'auto',
        overflowY: wrap ? 'visible' : 'hidden',
        /* A visible scrollbar gutter would add ~10 dp to a 48 dp row and put the group's height at
           58 — the file draws 48. Chip rows are swiped or arrowed, not scrollbar-dragged, so the
           gutter is suppressed and keyboard reach is carried by the roving tabindex below. */
        scrollbarWidth: 'none',
        ...style
      }}
      {...rest}
    >
      {items.map((item, i) => (isList
        ? <span role="listitem" key={i} style={{ display: 'inline-flex' }}>{renderChip(item, i)}</span>
        : renderChip(item, i)))}
    </div>
  );
}

export default M3ChipGroup;
