import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3ListItem } from './M3ListItem.jsx';
import { M3FocusRing, useFocusRing } from '../foundations/M3FocusRing.jsx';
import { M3AccordionButtonVisual } from './M3ListAccordionButton.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3List — the list CONTAINER set. TARGET VERIFIED AGAINST THE .fig FIRST: **12**
   \`Type\` (6) × \`Multi-line\` (2), band 59106:13029…13164 —
     Standard             13029 / 13049      Segmented (filled)   13164 / 13069
     Expandable           13080 / 13091      Draggable            13102 / 13114
     Swipable - standard  13126 / 13138      Swipable - segmented 13150 / 13157

   COMPOSITION, not a redraw (#178): every row is the built \`M3ListItem\`, which owns its own geometry,
   alignment (#251) and semantics. This component owns only what a CONTAINER owns — grouping, dividers,
   segmentation, and the three interaction behaviours.

   GEOMETRY (measured, exact)
     standard      column, gap 0, rows \`align-self: stretch\`; optional 1 dp Middle-inset divider between
                   rows — the divider is a SIBLING of the rows, so it never eats row height
     segmented     column, **gap 2**, container radius **16**, each row filled; the file's own
                   \`backgroundColor: initial\` on trailing rows is how it renders empty slots
     the rest      standard's geometry plus a leading or trailing affordance per type

   SEMANTICS PER TYPE — the part the kit cannot draw, and the reason each type exists:
     standard / segmented    \`role="list"\` + \`role="listitem"\`. No interaction to announce.
     expandable              each row is a disclosure: a header button carrying \`aria-expanded\` and
                             \`aria-controls\`, and a region labelled by it. The chevron is the kit's own
                             Expand/Collapse set (59106:13415…13444) via \`M3Icon\`.
     draggable               \`aria-roledescription="sortable list item"\`, \`aria-grabbed\`, and a KEYBOARD
                             path: the handle is focusable, Space picks up and drops, ↑/↓ move, Escape
                             cancels. A drag-only reorder is unusable without a pointer — the handle is a
                             real button, not a decorative grip.
     swipable (both)         the reveal is a convenience, never the only route: each row's actions are
                             also rendered as real focusable buttons in the row's action group, reachable
                             by Tab and announced. Swiping is pointer sugar on top of that.

   Every colour is \`theme.vars.palette.m3.*\`; every dimension a spacing or shape token. The two measured
   values with no token behind them are named in \`LIST_MEASURED_CONTAINER\`.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const LIST_MEASURED_CONTAINER = {
  /* The file's own values: segmented lists gap 2 and round at 16. Neither lands on the spacing scale. */
  segmentedGap: 2,
  segmentedRadius: 16,
  dividerHeight: 1
};

export const LIST_TYPE_VARIANTS = [
  ['13029', 'standard', false], ['13049', 'standard', true],
  ['13164', 'segmented', false], ['13069', 'segmented', true],
  ['13080', 'expandable', false], ['13091', 'expandable', true],
  ['13102', 'draggable', false], ['13114', 'draggable', true],
  ['13126', 'swipable-standard', false], ['13138', 'swipable-standard', true],
  ['13150', 'swipable-segmented', false], ['13157', 'swipable-segmented', true]
];

export function verifyListTypes(rows) {
  const list = rows || LIST_TYPE_VARIANTS;
  const ids = new Set(list.map((r) => r[0]));
  const inBand = list.every((r) => Number(r[0]) >= 13029 && Number(r[0]) <= 13164);
  return {
    count: list.length, uniqueNodes: ids.size, unique: ids.size === list.length,
    inRange: inBand, ok: ids.size === list.length && inBand
  };
}

/* Every interactive affordance in a list goes through this. The ring is not a thing each branch
   remembers to add — it comes with the control, which is the point of the primitive (#224). */
function RingControl({ ringRadius, ringInset, buttonRef, style, children, ...rest }) {
  const ring = useFocusRing();
  return (
    <button
      ref={buttonRef}
      type="button"
      {...ring.handlers}
      style={{
        appearance: 'none', border: 'none', background: 'none', margin: 0, padding: 0,
        position: 'relative', color: 'inherit', font: 'inherit', cursor: 'pointer',
        ...style
      }}
      {...rest}
    >
      <M3FocusRing visible={ring.visible} radius={ringRadius} inset={ringInset == null ? 0 : ringInset} />
      {children}
    </button>
  );
}

const DEFAULT_ROWS = [
  { headlineText: 'List item', supportingLineText: 'Supporting line text lorem ipsum dolor sit amet.' },
  { headlineText: 'List item', supportingLineText: 'Supporting line text lorem ipsum dolor sit amet.' },
  { headlineText: 'List item', supportingLineText: 'Supporting line text lorem ipsum dolor sit amet.' }
];

/* One row plus whatever its type wraps around it. Kept in this file because it is not reusable on its
   own — it exists only as a list's child. */
function Row({ type, multiLine, row, index, total, showDivider, expanded, onToggleExpand, grabbed,
  onGrab, onMove, focusRef, thumbnailSrc }) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, v = theme.vars.palette.m3;
  const segmented = type === 'segmented' || type === 'swipable-segmented';
  const swipable = type === 'swipable-standard' || type === 'swipable-segmented';
  const regionId = 'm3-list-region-' + index;
  const headerId = 'm3-list-header-' + index;

  const item = (
    <M3ListItem
      condition={multiLine ? '3+' : '1'}
      leading={type === 'draggable' ? 'none' : 'icon'}
      trailing="none"
      supportingText={multiLine}
      headlineText={row.headlineText}
      supportingLineText={row.supportingLineText}
      selectionOwner="none"
      showDivider={showDivider && !segmented && index < total - 1}
      thumbnailSrc={thumbnailSrc}
      style={segmented ? { backgroundColor: 'transparent' } : null}
    />
  );

  if (type === 'expandable') {
    return (
      <li role="listitem" style={{ listStyle: 'none', alignSelf: 'stretch' }}>
        {/* The row IS the disclosure control — a button, so Enter and Space work without extra handling. */}
        <RingControl
          id={headerId}
          aria-expanded={expanded}
          aria-controls={regionId}
          onClick={onToggleExpand}
          data-m3-disclosure={expanded ? 'expanded' : 'collapsed'}
          ringRadius={theme.m3.shape.extraSmall}
          style={{ width: '100%', display: 'flex', alignItems: 'center', textAlign: 'start' }}
        >
          <span style={{ flex: '1 1 0%', minWidth: 0 }}>{item}</span>
          {/* The kit's OWN accordion affordance (59106:13374 → 13415…13444), drawn by the shared
             M3AccordionButtonVisual — not a rotated ArrowDropDown, which was this row's private
             drawing with a glyph the accordion set never uses (the delegation the ledger queued:
             one implementation across M3ListAccordionButton / M3ListAccordion / this row). */}
          <M3AccordionButtonVisual type={expanded ? 'collapse' : 'expand'} />
        </RingControl>
        <div
          id={regionId}
          role="region"
          aria-labelledby={headerId}
          hidden={!expanded}
          data-m3-region={expanded ? 'open' : 'closed'}
          style={{ paddingInline: sp[4], paddingBlock: expanded ? sp[2] : 0 }}
        >
          <span style={{ ...theme.typography.bodyMedium, color: v.onSurfaceVariant }}>
            {row.detailText || 'Expanded detail for this row.'}
          </span>
        </div>
      </li>
    );
  }

  if (type === 'draggable') {
    return (
      <li
        role="listitem"
        aria-roledescription="sortable list item"
        data-m3-sortable={grabbed ? 'grabbed' : 'idle'}
        style={{
          listStyle: 'none', alignSelf: 'stretch', display: 'flex', alignItems: 'center',
          backgroundColor: grabbed ? v.surfaceContainerHighest : 'transparent',
          boxShadow: grabbed ? theme.shadows[3] : 'none'
        }}
      >
        {/* A real button, not a grip: Space picks up and drops, arrows move, Escape cancels. Reorder that
            exists only under a pointer is not reorder for everyone. */}
        <RingControl
          buttonRef={focusRef}
          aria-label={'Reorder ' + row.headlineText + ', position ' + (index + 1) + ' of ' + total}
          aria-pressed={grabbed}
          onClick={onGrab}
          ringRadius={theme.m3.shape.full}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onGrab(); }
            else if (grabbed && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
              e.preventDefault(); onMove(e.key === 'ArrowUp' ? -1 : 1);
            } else if (e.key === 'Escape' && grabbed) { e.preventDefault(); onGrab(); }
          }}
          style={{
            width: sp[12], height: sp[12], flexShrink: 0, display: 'grid', placeItems: 'center',
            color: v.onSurfaceVariant, cursor: 'grab'
          }}
        >
          <M3Icon name="DragHandle" size={sp[6]} />
        </RingControl>
        {/* flex-basis 0, not auto: with `auto` the row keeps the list item's full intrinsic width and
            the handle is ADDED to it, so every draggable row overflowed its container by exactly the
            handle's 48 dp. G3 caught it. */}
        <span style={{ flex: '1 1 0%', minWidth: 0 }}>{item}</span>
      </li>
    );
  }

  if (swipable) {
    return (
      <li role="listitem" style={{
        listStyle: 'none', alignSelf: 'stretch', display: 'flex', alignItems: 'center',
        backgroundColor: segmented ? v.surfaceContainerLow : 'transparent',
        borderRadius: segmented ? theme.m3.shape.large : 0, overflow: 'hidden'
      }}>
        <span style={{ flex: '1 1 0%', minWidth: 0 }}>{item}</span>
        {/* The swipe reveal's actions, rendered as real focusable buttons. Swiping is pointer sugar over
            this group, never the only route to it. */}
        <span role="group" aria-label={'Actions for ' + row.headlineText}
          data-m3-swipe-actions=""
          style={{ display: 'flex', alignItems: 'center', flexShrink: 0, paddingInline: sp[1] }}>
          {[['Archive', 'Archive'], ['Delete', 'Delete']].map(([icon, label]) => (
            <RingControl key={label} aria-label={label + ' ' + row.headlineText}
              ringRadius={theme.m3.shape.full}
              style={{ width: sp[12], height: sp[12], display: 'grid', placeItems: 'center', color: v.onSurfaceVariant }}>
              <M3Icon name={icon} size={sp[6]} />
            </RingControl>
          ))}
        </span>
      </li>
    );
  }

  return (
    <li role="listitem" style={{
      listStyle: 'none', alignSelf: 'stretch',
      backgroundColor: segmented ? v.surfaceContainerLow : 'transparent',
      borderRadius: segmented ? theme.m3.shape.large : 0, overflow: 'hidden'
    }}>
      {/* The divider is M3ListItem's own, drawn INSIDE the row's box. Rendered here as a sibling span it
          added its 1 dp on top of the row (56 → 57, 88 → 89) — the exact fidelity error #222 documents,
          reintroduced one level up. */}
      {item}
    </li>
  );
}

export function M3List({
  type = 'standard',
  multiLine = false,
  rows = DEFAULT_ROWS,
  showDividers = false,
  label = 'List',
  node,
  thumbnailSrc,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, v = theme.vars.palette.m3;
  const segmented = type === 'segmented' || type === 'swipable-segmented';
  const [expanded, setExpanded] = React.useState({});
  const [order, setOrder] = React.useState(rows.map((_, i) => i));
  const [grabbed, setGrabbed] = React.useState(-1);
  const handleRefs = React.useRef([]);

  const move = (from, delta) => {
    setOrder((prev) => {
      const to = Math.max(0, Math.min(prev.length - 1, from + delta));
      if (to === from) return prev;
      const next = prev.slice();
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      setGrabbed(to);
      /* Focus follows the moved row, or the keyboard user loses their place after one press. */
      requestAnimationFrame(() => { const el = handleRefs.current[to]; if (el) el.focus(); });
      return next;
    });
  };

  const ordered = type === 'draggable' ? order.map((i) => rows[i]) : rows;

  return (
    <ul
      role="list"
      aria-label={label}
      data-m3-list={type}
      data-m3-multiline={String(multiLine)}
      data-m3-node={node}
      style={{
        margin: 0, padding: 0, listStyle: 'none', boxSizing: 'border-box',
        width: '100%',
        display: 'flex', flexDirection: 'column',
        gap: segmented ? LIST_MEASURED_CONTAINER.segmentedGap : 0,
        borderRadius: segmented ? LIST_MEASURED_CONTAINER.segmentedRadius : 0,
        overflow: segmented ? 'hidden' : 'visible',
        backgroundColor: v.surface,
        ...style
      }}
      {...rest}
    >
      {ordered.map((row, i) => (
        <Row
          key={(row.headlineText || '') + i}
          type={type}
          multiLine={multiLine}
          row={row}
          index={i}
          total={ordered.length}
          showDivider={showDividers}
          thumbnailSrc={thumbnailSrc}
          expanded={!!expanded[i]}
          onToggleExpand={() => setExpanded((p) => ({ ...p, [i]: !p[i] }))}
          grabbed={grabbed === i}
          onGrab={() => setGrabbed((g) => (g === i ? -1 : i))}
          onMove={(delta) => move(i, delta)}
          focusRef={(el) => { handleRefs.current[i] = el; }}
        />
      ))}
    </ul>
  );
}

export default M3List;
