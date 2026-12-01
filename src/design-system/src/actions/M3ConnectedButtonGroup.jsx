import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { ICON_BUTTON_LADDER } from './M3IconButton.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3ConnectedButtonGroup — Buttons leaf 10b of 10: CONNECTED BUTTON GROUP. Closes the family.

   Kit set `Connected button group`: type(round|square) × size(xs–xl) = **10 variants**, 10 distinct
   bodies. Verified against the .fig first: the file's own instances are named
   `Connected button group/Round/Small/2` and `…/Small/4` — the SAME set at two segment counts, which
   is the file telling us plainly that segment count is content, not an axis. #52 applied:
   `show3rdSegment` / `show4thSegment` / `show5thSegment` are replaced by `items`.

   ⚠ MEASURED, AND IT CONTRADICTS OUR OWN DOC: the segments are NOT edge-merged. Every one of the ten
   bodies carries `gap: 2` — a 2 dp gutter runs between segments at every size. `button-groups.md`
   says "zero gap and shared borders"; the file disagrees, and the file wins. Logged as #139.

   Two more measured facts worth stating because both invert an expectation set elsewhere in this
   library:
   · Selection CHANGES THE SHAPE here. An unselected segment carries the size's square radius (12 at
     xs); selected, it becomes a pill. Toggle buttons deliberately do NOT do this (leaf 2) — connected
     groups do. The radius is the selection cue as much as the fill is.
   · The group's outer radius is a pill computed from the painted height — 16/20/28/48/68 for
     32/40/56/96/136. Written as half the height rather than `shape.full` for the reason #138 records:
     an oversized radius makes CSS scale the inner corners down proportionally, squaring the joints.

   Colour roles measured from the segment blocks: unselected `secondary-container` /
   `on-secondary-container`; selected `secondary` / `on-secondary`. It deepens within one family
   rather than inverting.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* The 2 dp gutter, measured identically in all ten bodies. */
export const CONNECTED_GAP = 2;

/* The kit ships no `Remove` or `ZoomOut` glyph, so the doc's zoom example cannot be drawn from this
   icon set — its other example, previous / next, can. Same class of gap as the missing plain `Menu`
   glyph (app bars) and the missing filled `Favorite` twin (icon buttons). */
const DEFAULT_CONNECTED_ITEMS = [
  { icon: 'ArrowBack', label: 'Previous' },
  { icon: 'ArrowForward', label: 'Next' }
];

export function M3ConnectedButtonGroup({
  type = 'round',
  size = 'md',
  items = DEFAULT_CONNECTED_ITEMS,
  selectedIndex = null,
  onSelect,
  singleSelect = false,
  groupLabel = 'Connected actions',
  state = 'enabled',
  showLabels = false,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const st = theme.m3.state;
  const v = theme.vars.palette.m3;
  const step = ICON_BUTTON_LADDER[size] || ICON_BUTTON_LADDER.md;
  const disabled = state === 'disabled';

  if (items.length > 5 && typeof console !== 'undefined') {
    console.warn('M3ConnectedButtonGroup: ' + items.length + ' segments exceeds the kit ceiling of 5.');
  }

  /* Outer corner = pill of the painted height when round; the size's square radius otherwise. */
  const outer = type === 'round' ? step.h / 2 : step.square;
  const inner = step.square;

  return (
    <div
      role={singleSelect ? 'radiogroup' : 'group'}
      aria-label={groupLabel}
      data-m3-group="connected"
      data-m3-shape={type}
      data-m3-size={size}
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: CONNECTED_GAP,
        width: 'fit-content',
        ...style
      }}
      {...rest}
    >
      {items.map((item, i) => {
        const selected = selectedIndex === i;
        const first = i === 0, last = i === items.length - 1;
        /* Selected segments go pill; unselected keep the square radius. Ends carry the group's
           outer corner on their outside edge only — that asymmetry is what reads as "one control". */
        const segPill = step.h / 2;
        const startR = selected ? segPill : (first ? outer : inner);
        const endR = selected ? segPill : (last ? outer : inner);

        const container = disabled
          ? stateLayerColor(v.onSurface, st.disabledContainer)
          : selected ? v.secondary : v.secondaryContainer;
        const ink = disabled
          ? stateLayerColor(v.onSurface, st.disabledContent)
          : selected ? v.onSecondary : v.onSecondaryContainer;
        const layer = stateLayerColor(ink, disabled ? 0 : stateOpacity(state, st));

        return (
          <button
            key={i}
            type="button"
            role={singleSelect ? 'radio' : undefined}
            aria-checked={singleSelect ? selected : undefined}
            aria-pressed={singleSelect ? undefined : selected}
            aria-label={showLabels ? undefined : item.label}
            title={item.label}
            disabled={disabled}
            tabIndex={singleSelect ? (selected || (selectedIndex === null && i === 0) ? 0 : -1) : 0}
            onClick={() => onSelect && onSelect(i)}
            data-m3-segment={i}
            data-m3-selected={String(selected)}
            style={{
              appearance: 'none',
              border: 'none',
              margin: 0,
              boxSizing: 'border-box',
              flex: '1 1 auto',
              minWidth: step.box,
              height: step.h,
              minHeight: step.box,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.m3.spacing[1],
              paddingInline: theme.m3.spacing[3],
              borderStartStartRadius: startR,
              borderEndStartRadius: startR,
              borderStartEndRadius: endR,
              borderEndEndRadius: endR,
              backgroundColor: container,
              backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
              color: ink,
              cursor: disabled ? 'not-allowed' : 'pointer',
              transition: spatialTransition(theme, 'border-radius', 'fast') + ', ' + effectsTransition(theme, 'background-color'),
              outline: state === 'focused' ? theme.m3.spacing[1] * 0.75 + 'px solid ' + v.secondary : 'none',
              outlineOffset: theme.m3.spacing[1] / 2
            }}
          >
            <M3Icon name={selected && item.selectedIcon ? item.selectedIcon : item.icon} size={step.glyph} />
            {showLabels && (
              <span style={{ ...theme.typography.labelLarge, whiteSpace: 'nowrap' }}>{item.label}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default M3ConnectedButtonGroup;
