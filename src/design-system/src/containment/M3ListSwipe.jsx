import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3ListItem } from './M3ListItem.jsx';
import { M3RevealElement, REVEAL_MEASURED } from './M3RevealElement.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3ListSwipe — the swipable list row.
   TARGET VERIFIED AGAINST THE .fig FIRST: **4** — `Swipe state=Default` (59106:13322), `Initiate reveal`
   (13324), `Swipe Action` (13330), `Revealed` (13327). Confirms the seed's |4|.

   COMPOSITION, not redraw (#178): the row is `M3ListItem`, the action rail is the corrected
   `M3RevealElement`. This component owns only the CLIPPING BOX and how far the row has travelled.

   GEOMETRY (measured, exact — every state): 280 × 52 · `overflow: hidden` · flex row · gap 2 ·
   **justify-content: flex-end**. The states differ only in what sits inside that box:
     Default (13322)    the row alone at `flex-grow: 1` — no rail at all, nothing revealed.
     Initiate reveal    the row plus the rail's 8 dp slivers.
     Swipe action       the row plus the rail with its committed action stretched to 120.
     Revealed (13327)   the row pinned at its FULL 280 plus the 148 rail — 428 dp of content in a 280 dp
                        clipped box.

   #276 — THE ROW IS NOT RESIZED; IT IS PUSHED OUT OF THE BOX. That 428-in-280 is the whole mechanism:
   `justify-content: flex-end` keeps the rail against the trailing edge, `overflow: hidden` clips, and the
   row's own left edge travels off-screen. A component that shrank the row to 132 to "make room" would look
   similar at rest and be wrong — the row's content would reflow, its headline would truncate, and the
   width the file measures (280) would be gone. So the row keeps `flex-shrink: 0` at its full width and the
   translation is the state.

   #274 — the revealed rail's buttons are Tab-reachable WITHOUT the gesture. The rail is rendered whenever
   it has operable buttons, so a keyboard user reaches Archive / Delete / Favourite by tabbing; the
   swipe merely uncovers what is already there. `Default` has no rail because the file's Default has none —
   a row with no actions to reveal. Where a swipable row's actions must always be reachable, use
   `revealed` (or the container set's action group), never `default`.

   #271 — the file's `rgb(255,255,255)` row fill is `surface-container-lowest`, the token that equals it in
   light and re-themes elsewhere.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const SWIPE_MEASURED = {
  boxWidth: 280,   // the clipping box, every state
  boxHeight: 52,
  gap: 2,
  /* Revealed pins the row at the FULL box width and lets the rail overflow — 280 + 2 + 148 = 430 laid out
     in a 280 box (the file's instance widths are 280 and 148). */
  rowWidth: 280,
  railWidth: 148
};

export const SWIPE_VARIANTS = [
  ['13322', 'default'],
  ['13324', 'initiate-reveal'],
  ['13330', 'swipe-action'],
  ['13327', 'revealed']
];

/* Which rail stage each swipe state shows. `default` shows none. */
const RAIL_FOR = {
  'default': null,
  'initiate-reveal': 'initiate-reveal',
  'swipe-action': 'swipe-action',
  'revealed': 'revealed'
};

export function M3ListSwipe({
  state = 'default',
  actions = 3,
  items,
  headlineText = 'List item',
  supportingLineText,
  supportingText = false,
  leading = 'icon',
  trailing = 'none',
  trailingIcon,
  trailingSupportingText,
  actionsLabel = 'Row actions',
  node,
  pinnedFocus,
  onAction,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const railType = RAIL_FOR[state] || null;

  return (
    <div
      data-m3-swipe={node || state}
      data-m3-swipe-state={state}
      style={{
        position: 'relative',
        boxSizing: 'border-box',
        width: '100%',
        height: SWIPE_MEASURED.boxHeight,
        /* The clip is the mechanism (#276) — without it the pushed-aside row would simply overflow. */
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'row',
        gap: SWIPE_MEASURED.gap,
        justifyContent: 'flex-end',
        alignItems: 'center',
        backgroundColor: v.surfaceContainerLowest,
        ...style
      }}
      {...rest}
    >
      <div
        data-m3-swipe-row=""
        style={{
          /* Default lets the row fill the box; every revealed stage keeps it at full width and pushes it
             out of frame rather than reflowing its content (#276). */
          flexGrow: railType ? 0 : 1,
          flexShrink: 0,
          width: railType ? '100%' : undefined,
          alignSelf: 'stretch',
          minWidth: 0
        }}
      >
        <M3ListItem
          condition={supportingText ? '2' : '1'}
          leading={leading}
          trailing={trailing}
          trailingIcon={trailingIcon}
          trailingSupportingText={trailingSupportingText}
          supportingText={supportingText}
          headlineText={headlineText}
          supportingLineText={supportingLineText}
          selectionOwner="none"
          interactive
          style={{ backgroundColor: 'transparent' }}
        />
      </div>

      {railType && (
        <M3RevealElement
          actions={actions}
          type={railType}
          items={items}
          label={actionsLabel}
          pinnedFocus={pinnedFocus}
          onAction={onAction}
          style={{ alignSelf: 'stretch', height: REVEAL_MEASURED.height }}
        />
      )}
    </div>
  );
}

export default M3ListSwipe;
