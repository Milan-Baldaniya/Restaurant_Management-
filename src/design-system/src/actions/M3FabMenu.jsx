import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3FabMenu — Buttons leaf 7 of 10: FAB MENU.
   Kit set `FAB menu` (node 57998:42986): **3 variants** — one per container colour. Verified against
   the .fig (ruling 2): the symbol names read `Color=Tertiary container, Segments=3`, and the three
   colours are primary / secondary / tertiary container. The target of 3 is right.

   ⚠ #52 — THE API IS NORMALISED, DELIBERATELY.
   The kit models the menu as **six fixed segment slots** (`menu_segment1Slot` … `menu_segment6Slot`)
   with the surplus ones switched off by a visibility boolean, and pins `Segments=3` as a
   single-value axis. Read literally that is "one meaningless axis plus five booleans" — exactly the
   shape #52 forbids. This component takes an **`items` array of 3–6 segments** instead. Same
   rendering, honest API: the count is the array length, and a segment is data (label + icon), not a
   slot to switch on.

   Segments are CONTENT, not variants — which is why the leaf is 3 and not 3 × 4 permutations.

   Geometry measured from the .fig:
     segment  h 56, radius 28, padding 16/24, gap 8, label 16/24
     FAB      56 × 56, radius 28, glyph 20
     menu gap 4 between segments · 8 between the menu and the FAB · column, right-aligned

   Colour pairs measured per variant: the segment container is the *container* role and the FAB is
   the matching *base* role — e.g. tertiary-container segments above a tertiary FAB.

   Standing HC rule: both the FAB and the segments are shadow-separated, so each takes a 1 dp
   `outline` hairline where this theme flattens shadows.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const FAB_MENU_MEASURED = {
  segmentHeight: 56, segmentPadInline: 24, segmentGap: 8,
  menuGap: 4, stackGap: 8, fabBox: 56, fabGlyph: 20, segmentGlyph: 24
};

/** The kit's three colours. `segment`/`onSegment` dress the menu items; `fab`/`onFab` the button. */
function menuColors(theme) {
  const v = theme.vars.palette.m3;
  return {
    'primary-container': { segment: v.primaryContainer, onSegment: v.onPrimaryContainer, fab: v.primary, onFab: v.onPrimary },
    'secondary-container': { segment: v.secondaryContainer, onSegment: v.onSecondaryContainer, fab: v.secondary, onFab: v.onSecondary },
    'tertiary-container': { segment: v.tertiaryContainer, onSegment: v.onTertiaryContainer, fab: v.tertiary, onFab: v.onTertiary }
  };
}

const DEFAULT_FAB_MENU_ITEMS = [
  { label: 'Label', icon: 'Edit' },
  { label: 'Label', icon: 'Share' },
  { label: 'Label', icon: 'Settings' }
];

function FabMenuSegment({ item, roles, index }) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, st = theme.m3.state, v = theme.vars.palette.m3;
  const hc = !!theme.m3.highContrast;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const live = pressed ? 'pressed' : hovered ? 'hovered' : 'enabled';
  const layer = stateLayerColor(roles.onSegment, stateOpacity(live, st));
  return (
    <button
      type="button"
      onClick={item.onClick}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      data-m3-fabmenu-segment={String(index)}
      style={{
        appearance: 'none',
        margin: 0,
        border: 'none',
        boxSizing: 'border-box',
        height: FAB_MENU_MEASURED.segmentHeight,
        paddingInline: FAB_MENU_MEASURED.segmentPadInline,
        display: 'inline-flex',
        alignItems: 'center',
        gap: FAB_MENU_MEASURED.segmentGap,
        borderRadius: theme.m3.shape.full,
        backgroundColor: roles.segment,
        backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
        color: roles.onSegment,
        boxShadow: theme.shadows[3],
        outline: hc ? sp[1] / 4 + 'px solid ' + v.outline : 'none',
        cursor: 'pointer',
        transition: effectsTransition(theme, 'background-color')
      }}
    >
      {item.icon && <M3Icon name={item.icon} size={FAB_MENU_MEASURED.segmentGlyph} />}
      <span style={{ ...theme.typography.titleMedium, whiteSpace: 'nowrap' }}>{item.label}</span>
    </button>
  );
}

export function M3FabMenu({
  color = 'primary-container',
  items = DEFAULT_FAB_MENU_ITEMS,
  open = true,
  icon = 'Add',
  label = 'Open menu',
  onToggle,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, st = theme.m3.state, v = theme.vars.palette.m3;
  const roles = menuColors(theme)[color] || menuColors(theme)['primary-container'];
  const hc = !!theme.m3.highContrast;

  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const live = pressed ? 'pressed' : hovered ? 'hovered' : 'enabled';
  const fabLayer = stateLayerColor(roles.onFab, stateOpacity(live, st));

  /* The kit ships six slots; this clamps the array to the same 3–6 range rather than pretending
     any length works. Out-of-range input is a caller bug worth surfacing. */
  const shown = items.slice(0, 6);
  if (typeof console !== 'undefined' && (items.length < 3 || items.length > 6)) {
    console.warn('M3FabMenu: the kit supports 3–6 segments; received ' + items.length + '.');
  }

  return (
    <div
      data-m3-fabmenu={color}
      data-m3-segments={String(shown.length)}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: FAB_MENU_MEASURED.stackGap,
        ...style
      }}
      {...rest}
    >
      {open && (
        <div role="menu" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: FAB_MENU_MEASURED.menuGap }}>
          {shown.map((item, i) => <FabMenuSegment key={i} item={item} roles={roles} index={i} />)}
        </div>
      )}
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-expanded={open}
        onClick={() => onToggle && onToggle(!open)}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => { setHovered(false); setPressed(false); }}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        style={{
          appearance: 'none',
          margin: 0,
          padding: 0,
          border: 'none',
          width: FAB_MENU_MEASURED.fabBox,
          height: FAB_MENU_MEASURED.fabBox,
          display: 'grid',
          placeItems: 'center',
          borderRadius: theme.m3.shape.full,
          backgroundColor: roles.fab,
          backgroundImage: 'linear-gradient(' + fabLayer + ', ' + fabLayer + ')',
          color: roles.onFab,
          boxShadow: theme.shadows[3],
          outline: hc ? sp[1] / 4 + 'px solid ' + v.outline : 'none',
          cursor: 'pointer'
        }}
      >
        <M3Icon name={icon} size={FAB_MENU_MEASURED.fabGlyph} />
      </button>
    </div>
  );
}

export default M3FabMenu;
