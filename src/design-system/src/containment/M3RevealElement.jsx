import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3FocusRing, useFocusRing } from '../foundations/M3FocusRing.jsx';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3RevealElement — the swipe reveal's action rail.
   TARGET VERIFIED AGAINST THE .fig FIRST: **9** — `Actions` (1 | 2 | 3) × `Type` (Initiate reveal |
   Swipe action | Revealed), nodes 59106:13387 · 13389 · 13391 · 13393 · 13396 · 13399 · 13403 · 13407 ·
   13410. This is a family of its own, part of the 37 list building blocks — NOT one of Swipe's 4 states.
   Swipe composes it, which is why it is built first (#178: otherwise Swipe would invent it).

   #273 — THE THREE TYPES ARE STAGES OF ONE GESTURE, NOT THREE STYLES. Measured:
     Initiate reveal   the actions are **8 dp slivers** — a peek as the row starts to move. 13387 is
                       8 × 48, radius 30, filled `primary`, and carries NO icon: there is nothing to
                       press yet.
     Swipe action      the committed action **stretches to 120 dp** (13391) and the others stay slivers.
                       This is the threshold-passed state, not "a wider button".
     Revealed          every action is a real icon button at rest — element 01 at **52**, elements 02
                       and 03 at **48** (13389 / 13399).
   So `type` is a gesture phase. Reading it as a visual variant would have produced three interchangeable
   rails and lost the meaning.

   #274 — THE KEYBOARD PATH IS THE `revealed` STAGE, AND THAT IS THE WHOLE POINT. Slivers have no icon,
   no label and no target: mid-gesture there is nothing a keyboard could focus. So `initiate-reveal` and
   the un-committed slivers of `swipe-action` are `aria-hidden` decoration, and the operable buttons exist
   only in `revealed` — which is exactly why a swipable row must expose that rail to Tab without requiring
   the gesture (the rule carried from the list container set). Swipe is pointer sugar over these buttons.

   ROLES, from the file's own component names: element 01 is `Icon button` (primary / on-primary ink),
   02 is `Icon button - tonal`, 03 is `Icon button togglable - tonal` (secondary-container /
   on-secondary-container, ink measured `rgb(74,68,89)` = on-secondary-container). DOM order is 03 → 02 →
   01, so the primary action sits nearest the row's edge — preserved verbatim.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const REVEAL_MEASURED = {
  height: 48,          // every variant, all three types
  gap: 2,              // between elements
  sliverWidth: 8,      // initiate reveal, and the un-committed elements of swipe action
  sliverRadius: 30,    // the sliver's own radius; icon buttons use shape.full
  /* #275 — at rest the element width follows the ACTION COUNT. Container widths measured at
     52 (13389, one action) · 98 (13393, two) · 148 (13399, three) — i.e. 52 alone, else 48 each. */
  singleWidth: 52,
  groupedWidth: 48,
  committedWidth: 120  // swipe action, the committed element
};

/* The 9 the file ships. */
export const REVEAL_VARIANTS = [
  ['13387', 1, 'initiate-reveal'], ['13391', 1, 'swipe-action'], ['13389', 1, 'revealed'],
  ['13407', 2, 'initiate-reveal'], ['13396', 2, 'swipe-action'], ['13393', 2, 'revealed'],
  ['13410', 3, 'initiate-reveal'], ['13403', 3, 'swipe-action'], ['13399', 3, 'revealed']
];

/* Element identity by index. The ROLES are the file's (01 `Icon button`, 02 and 03 tonal); the GLYPHS and
   labels here are the library's defaults, not a kit mapping — the file uses a different glyph per variant
   (Edit2 in 13389 and 13399, Archive2 in 13391, MoveItem for 02, Star for 03), so no single triple could
   honestly be called "the kit's". Override with `items`. */
const ELEMENT = {
  1: { role: 'primary', icon: 'Archive', label: 'Archive' },
  2: { role: 'tonal', icon: 'Delete', label: 'Delete' },
  3: { role: 'tonal', icon: 'Star', label: 'Favourite' }
};

function Element({ index, type, committed, action, onAction, pinned, count }) {
  const theme = useM3Theme();
  const st = theme.m3.state, v = theme.vars.palette.m3;
  const spec = ELEMENT[index] || ELEMENT[1];
  /* `pinned` renders the focused body at rest for a spec sheet — the same mechanism every other
     component exposes through `state`. Without it a proof board has no focused subject at all, and F1/F2
     have nothing to measure; they failed for exactly that reason on the first run. */
  const focus = useFocusRing(pinned ? 'focused' : undefined);
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);

  const isPrimary = spec.role === 'primary';
  const container = isPrimary ? v.primary : v.secondaryContainer;
  const ink = isPrimary ? v.onPrimary : v.onSecondaryContainer;

  /* A sliver in `initiate-reveal`, and in `swipe-action` for everything except the committed element. */
  const sliver = type === 'initiate-reveal' || (type === 'swipe-action' && !committed);
  /* #275 — AT-REST WIDTH IS PER ACTION COUNT, NOT PER ROLE. Measured container widths are 52 / 98 / 148
     (13389 / 13393 / 13399), which resolve to one 52 dp element when there is a single action and 48 dp
     for EVERY element once there are two or three. My first cut read the 52 as "element 01 is primary so
     it is wider" and produced 102 and 152 — and G3 passed, because it asserted my rule instead of the
     file's. The rule is the count. */
  const restWidth = count === 1 ? REVEAL_MEASURED.singleWidth : REVEAL_MEASURED.groupedWidth;
  const width = sliver ? REVEAL_MEASURED.sliverWidth
    : committed && type === 'swipe-action' ? REVEAL_MEASURED.committedWidth
    : restWidth;

  const layerAlpha = pressed ? st.pressed : hovered ? st.hover : 0;
  const layer = layerAlpha
    ? 'linear-gradient(color-mix(in srgb, ' + ink + ' ' + layerAlpha * 100 + '%, transparent), color-mix(in srgb, ' + ink + ' ' + layerAlpha * 100 + '%, transparent))'
    : 'none';

  if (sliver) {
    /* No icon, no label, no target — #274. Decoration until the gesture resolves. */
    return (
      <span
        aria-hidden="true"
        data-m3-reveal-element={index}
        data-m3-reveal-stage="sliver"
        style={{
          width: REVEAL_MEASURED.sliverWidth,
          alignSelf: 'stretch',
          flexShrink: 0,
          borderRadius: REVEAL_MEASURED.sliverRadius,
          backgroundColor: container
        }}
      />
    );
  }

  return (
    <button
      type="button"
      aria-label={(action && action.label) || spec.label}
      data-m3-reveal-element={index}
      data-m3-reveal-stage={committed && type === 'swipe-action' ? 'committed' : 'button'}
      onClick={onAction}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      {...focus.handlers}
      style={{
        appearance: 'none', border: 'none', margin: 0, padding: 0,
        position: 'relative', boxSizing: 'border-box',
        width: width,
        alignSelf: 'stretch',
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        borderRadius: theme.m3.shape.full,
        backgroundColor: container,
        backgroundImage: layer,
        color: ink,
        cursor: 'pointer',
        transition: spatialTransition(theme, 'width', 'fast')
      }}
    >
      <M3Icon name={(action && action.icon) || spec.icon} size={theme.m3.spacing[6]} />
      <M3FocusRing visible={focus.visible} inset={theme.m3.spacing[1] / 2}
        radius={theme.m3.shape.full} over={isPrimary ? 'primary' : 'secondaryContainer'}
        width={theme.m3.spacing[1] * 0.75} />
    </button>
  );
}

export function M3RevealElement({
  actions = 1,
  type = 'revealed',
  items,
  label = 'Row actions',
  node,
  pinnedFocus,
  onAction,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const count = Math.max(1, Math.min(3, Number(actions) || 1));
  /* The file's DOM order: 03 → 02 → 01, so the primary action sits nearest the row's edge. */
  const order = [];
  for (let i = count; i >= 1; i--) order.push(i);
  const operable = type !== 'initiate-reveal';

  return (
    <div
      role={operable ? 'group' : undefined}
      aria-label={operable ? label : undefined}
      aria-hidden={operable ? undefined : 'true'}
      data-m3-reveal={node || (actions + '/' + type)}
      data-m3-reveal-actions={String(count)}
      data-m3-reveal-type={type}
      style={{
        height: REVEAL_MEASURED.height,
        /* Intrinsic, not stretched: the file gives the rail a FIXED width (52 / 98 / 148), so in a block
           parent a plain `display: flex` would have filled the line instead. It only measured correctly on
           the proof board because that board happens to place it in a flex row — I8 caught the difference
           when the check's positive control sat in a plain div. */
        width: 'fit-content',
        display: 'flex',
        flexDirection: 'row',
        gap: REVEAL_MEASURED.gap,
        justifyContent: 'center',
        alignItems: 'center',
        flexShrink: 0,
        ...style
      }}
      {...rest}
    >
      {order.map((i) => (
        <Element
          key={i}
          index={i}
          type={type}
          /* The committed action is the primary one — the file stretches element 01. */
          committed={i === 1}
          action={items ? items[i - 1] : null}
          pinned={pinnedFocus === i}
          count={count}
          onAction={onAction ? () => onAction(i) : undefined}
        />
      ))}
    </div>
  );
}

export default M3RevealElement;
