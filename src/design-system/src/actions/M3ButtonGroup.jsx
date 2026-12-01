import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3IconButtonToggle } from './M3IconButtonToggle.jsx';
import { M3Button } from './M3Button.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3ButtonGroup — Buttons leaf 10a of 10: STANDARD BUTTON GROUP. Closes the Buttons family with
   M3ConnectedButtonGroup.

   Kit set `Standard button group`: type(round|square) × size(xs–xl) × color(filled|tonal|outline)
   × buttonType(icon|label) = **60 variants**, 25 distinct bodies. Verified against the .fig before
   building: the `Button groups` section (node 57998:46351) and the `.d.ts` axes agree.

   #52 applied — `show5thButton` / `show6thButton` / `show7thButton` are GONE. A group's members are
   content, not variants: pass `items`. The kit models 4 fixed + 3 optional because Figma cannot
   express a list; code can. Same fix as the FAB menu's `segments` and the connected group's
   `show3rd–5thSegment`.

   Measured gutter ladder — and it runs BACKWARDS from what you would guess: the gap SHRINKS as the
   buttons grow (18 → 12 → 8). Small buttons need more air because their 48 dp targets already
   overlap their painted edges; large ones are separated by their own mass. The outer padding is
   exactly half the gap at xs and sm and zero from md up, so a group aligns flush in a toolbar while
   its buttons still clear the edge — a half-gutter, not a margin.

   Members are real components: `M3IconButtonToggle` (icon) or `M3Button` (label), both already
   proven in leaves 1–4. Nothing about their geometry, states or targets is restated here.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* Measured from the 25 distinct bodies of `StandardButtonGroup.jsx`. Geometry, not colour — nothing
   in tokens.css expresses a group's own gutter. */
export const BUTTON_GROUP_GUTTER = {
  xs: { gap: 18, outerPad: 9 },
  sm: { gap: 12, outerPad: 6 },
  md: { gap: 8, outerPad: 0 },
  lg: { gap: 8, outerPad: 0 },
  xl: { gap: 8, outerPad: 0 }
};

/* One emphasis per group (button-groups.md): a group with one filled member and three outlined ones
   is not a group. `color` therefore applies to every member — it is not a per-item prop. */
const ICON_GENERATION = { filled: 'filled', tonal: 'tonal', outline: 'outline' };
const LABEL_VARIANT = { filled: 'filled', tonal: 'tonal', outline: 'outlined' };

const DEFAULT_GROUP_ITEMS = [
  { icon: 'FormatBold', selectedIcon: 'FormatBold', label: 'Bold' },
  { icon: 'FormatItalic', selectedIcon: 'FormatItalic', label: 'Italic' },
  { icon: 'FormatUnderlined', selectedIcon: 'FormatUnderlined', label: 'Underline' },
  { icon: 'Star', selectedIcon: 'StarFilled', label: 'Favourite' }
];

export function M3ButtonGroup({
  type = 'round',
  size = 'md',
  color = 'tonal',
  buttonType = 'icon',
  items = DEFAULT_GROUP_ITEMS,
  groupLabel = 'Actions',
  state = 'enabled',
  selectedIndexes = [],
  onToggle,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const gutter = BUTTON_GROUP_GUTTER[size] || BUTTON_GROUP_GUTTER.md;

  /* 7 is the kit's ceiling and the doc's; past four in a row people stop reading and start hunting.
     Warn rather than silently truncate — the same rule as the badge's 99+ cap (#40). */
  if (items.length > 7 && typeof console !== 'undefined') {
    console.warn('M3ButtonGroup: ' + items.length + ' items exceeds the kit ceiling of 7 — move the rest into an overflow menu.');
  }

  return (
    <div
      role="group"
      aria-label={groupLabel}
      data-m3-group="standard"
      data-m3-shape={type}
      data-m3-size={size}
      data-m3-color={color}
      data-m3-button-type={buttonType}
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: gutter.gap,
        paddingInline: gutter.outerPad,
        width: 'fit-content',
        ...style
      }}
      {...rest}
    >
      {items.map((item, i) => buttonType === 'icon' ? (
        <M3IconButtonToggle
          key={i}
          generation={ICON_GENERATION[color]}
          size={size}
          shape={type}
          width="wide"
          state={state}
          selected={selectedIndexes.indexOf(i) !== -1}
          icon={item.icon}
          selectedIcon={item.selectedIcon || item.icon}
          label={item.label}
          onChange={onToggle ? (next) => onToggle(i, next) : undefined}
        />
      ) : (
        <M3Button
          key={i}
          variant={LABEL_VARIANT[color]}
          size={size}
          shape={type}
          state={state}
          label={item.label}
        />
      ))}
    </div>
  );
}

export default M3ButtonGroup;
