import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3SegmentedButton — Buttons leaf 8 of 10: SEGMENTED BUTTON.
   Kit set `Segmented button` (node 51892:7501): segments(2|3|4|5) × density(0|-1|-2|-3) = **16**.
   Target verified against the extraction's variant keys and the .fig geometry before building
   (ruling 2): heights 48 / 44 / 40 / 36 and widths 207 / 310 / 413 / 516 confirmed. No change.

   #53 — **only density 0 meets the 48 dp touch target.** The ladder is 48 / 44 / 40 / 36, so
   −1, −2 and −3 are *pointer-only* densities. This component does not paper over that: it keeps the
   measured heights, defaults to density 0, and marks the others in the type and at runtime. The
   render proof shows the ≥48 badge PASSING at density 0 and FAILING at −1/−2/−3 — an honest fail,
   labelled as intended, because hiding it would be the actual defect.

   #54 — **the kit's widths are proportions, not values.** 207 / 310 / 413 / 516 are just 2–5 × ~103.
   Pinning them would break the first container narrower than 516 and clip labels under text zoom.
   The control is full-bleed: `display: flex` with `flex: 1 1 0` segments, so it fills its container
   and splits it evenly at any width. The proof mounts it in a 320 px window to show no overflow.

   Selected segment, labels and icons are **content**, not axes — which is why the leaf is 16.

   Accessibility, from the doc: the group is a `radiogroup` with ONE tab stop; arrow keys move the
   selection inside it (the contract component libraries most often break). Each segment is a
   `radio` with `aria-checked`, and selection is carried by the container **and a check indicator**,
   never colour alone.

   The kit draws segments with `gap: -1` so adjacent outlines overlap into a single hairline. CSS
   cannot take a negative gap (same class as #38), so this uses `margin-left: -1px` on every segment
   after the first — the same result by a legal means.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* Measured — the one place these numbers live. `touchTarget` records the #53 verdict per density. */
export const SEGMENTED_DENSITY = {
  '0': { height: 48, touchTarget: true },
  '-1': { height: 44, touchTarget: false },
  '-2': { height: 40, touchTarget: false },
  '-3': { height: 36, touchTarget: false }
};
const SEGMENTED_HAIRLINE = 1;
/* The kit draws the segment glyph at 18 — off the spacing scale, so it is named once here. */
export const SEGMENTED_MEASURED = { glyph: 18 };

const DEFAULT_SEGMENTED_ITEMS = [
  { label: 'Label' }, { label: 'Label' }, { label: 'Label' }, { label: 'Label' }, { label: 'Label' }
];

function SegmentedSegment({ item, index, count, selected, density, onSelect }) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, st = theme.m3.state, sh = theme.m3.shape;
  const v = theme.vars.palette.m3;
  const step = SEGMENTED_DENSITY[density] || SEGMENTED_DENSITY['0'];
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const live = pressed ? 'pressed' : hovered ? 'hovered' : 'enabled';

  const ink = selected ? v.onSecondaryContainer : v.onSurface;
  const container = selected ? v.secondaryContainer : 'transparent';
  const layer = stateLayerColor(ink, stateOpacity(live, st));
  const first = index === 0;
  const last = index === count - 1;

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      tabIndex={selected ? 0 : -1}
      onClick={() => onSelect && onSelect(index)}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      data-m3-segment={String(index)}
      data-m3-selected={String(selected)}
      style={{
        appearance: 'none',
        /* #54 — no width: every segment takes an equal share of whatever the container gives. */
        flex: '1 1 0',
        minWidth: 0,
        height: step.height,
        boxSizing: 'border-box',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: sp[2],
        paddingInline: sp[3],
        margin: 0,
        /* The kit's `gap: -1` expressed legally — outlines overlap into one hairline. */
        marginLeft: first ? 0 : -SEGMENTED_HAIRLINE,
        border: SEGMENTED_HAIRLINE + 'px solid ' + v.outline,
        borderStartStartRadius: first ? sh.full : 0,
        borderEndStartRadius: first ? sh.full : 0,
        borderStartEndRadius: last ? sh.full : 0,
        borderEndEndRadius: last ? sh.full : 0,
        backgroundColor: container,
        backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
        color: ink,
        cursor: 'pointer',
        transition: effectsTransition(theme, 'background-color'),
        ...(live === 'focused' ? { outline: sp[1] / 2 + 'px solid ' + v.secondary } : null)
      }}
    >
      {/* Selection is container + check, never colour alone (doc, Accessibility). */}
      {selected
        ? <M3Icon name="Check" size={SEGMENTED_MEASURED.glyph} />
        : item.icon ? <M3Icon name={item.icon} size={SEGMENTED_MEASURED.glyph} /> : null}
      <span style={{ ...theme.typography.labelLarge, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {item.label}
      </span>
    </button>
  );
}

export function M3SegmentedButton({
  segments = 3,
  density = '0',
  items,
  selectedIndex = 0,
  onSelect,
  label = 'View',
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const count = Math.max(2, Math.min(Number(segments) || 3, 5));
  const list = (items || DEFAULT_SEGMENTED_ITEMS).slice(0, count);
  const [internal, setInternal] = React.useState(selectedIndex);
  const current = onSelect ? selectedIndex : internal;

  const choose = (i) => { if (onSelect) onSelect(i); else setInternal(i); };

  /* One tab stop for the group; arrows move the selection (doc, Accessibility). */
  const onKeyDown = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const delta = e.key === 'ArrowRight' ? 1 : -1;
    choose((current + delta + count) % count);
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      data-m3-segmented={String(count)}
      data-m3-density={String(density)}
      data-m3-touch-target={String((SEGMENTED_DENSITY[density] || SEGMENTED_DENSITY['0']).touchTarget)}
      style={{
        /* #54 — full-bleed. No width here either; the group fills its container. */
        display: 'flex',
        width: '100%',
        alignItems: 'stretch',
        ...style
      }}
      {...rest}
    >
      {list.map((item, i) => (
        <SegmentedSegment key={i} item={item} index={i} count={count} density={density}
          selected={i === current} onSelect={choose} />
      ))}
    </div>
  );
}

export default M3SegmentedButton;
