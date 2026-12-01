import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Divider — Dividers. TARGET VERIFIED AGAINST THE .fig FIRST: **7**, one set at 51816:5860–5872.
     Horizontal/Full-width 5860 · Inset 5868 · Middle-inset 5870 · Divider with subhead 5872
     Vertical/Full-width 5862 · Inset 5864 · Middle-inset 5866

   GEOMETRY — measured from the DRAWN LINE, not the container.
     horizontal   frame 320 · line **320 / 304 / 288 / 288** (full / inset / middle-inset / subhead)
     vertical     frame 120 · line **120 / 104 / 88**
     thickness    1 dp, `outline-variant`
     subhead      25 tall, padding 0 / 16, label 14 dp

   #213 — THE CONTAINER PADDING AND THE DRAWN LINE DISAGREE, AND THE LINE WINS. The extractor gives
   `Horizontal/Inset` a container padded 16 on BOTH sides, which would make it identical to
   Middle-inset — but its line is **304**, i.e. 16 off ONE end, while Middle-inset's is 288. The
   vertical trio confirms the pattern independently: 120 / 104 / 88. Had I trusted the padding, Inset
   and Middle-inset would have shipped as the same component under two names — the look-alike trap
   (#172, #182, #191, #194), this time inside one variant rather than between two sets.

   SEMANTICS, DECLARED PER VARIANT rather than assumed:
     `role="separator"` + `aria-orientation` when the divider SEPARATES content — that is the default,
     and it is what a divider is for.
     `role="presentation"` when it is decoration inside a component that already conveys the grouping
     (the dialog's rule above its actions, a card's internal rule) — announcing a separator there adds
     noise without information. Callers say which by passing `decorative`.
   The subhead variant is never decorative: it carries a label, so it is a labelled separator.

   HIGH CONTRAST (#60 / #147): `outline-variant` is the file's colour, and in the HC schemes the theme
   already raises it to a near-full-contrast value — check G4 measures the real contrast against the
   surface in every mode rather than assuming the token is enough.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const DIVIDER_MEASURED = {
  horizontalFrame: 320,
  verticalFrame: 120,
  line: { full: 320, inset: 304, 'middle-inset': 288, subhead: 288 },
  verticalLine: { full: 120, inset: 104, 'middle-inset': 88 },
  thickness: 1,
  subheadHeight: 25,
  subheadPadInline: 16
};

export const DIVIDER_VARIANTS = [
  ['horizontal', 'full'], ['horizontal', 'inset'], ['horizontal', 'middle-inset'], ['horizontal', 'subhead'],
  ['vertical', 'full'], ['vertical', 'inset'], ['vertical', 'middle-inset']
];

export function M3Divider({
  orientation = 'horizontal',
  inset = 'full',
  subhead = 'Subhead',
  decorative = false,
  length,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, ts = theme.typography, v = theme.vars.palette.m3;
  const m = DIVIDER_MEASURED;
  const vertical = orientation === 'vertical';
  const key = vertical && inset === 'subhead' ? 'full' : inset;
  const drawn = vertical ? m.verticalLine[key] : m.line[key];
  const frame = vertical ? m.verticalFrame : m.horizontalFrame;
  /* Inset trims ONE end, middle-inset both — expressed as the offset the measured line implies, so
     the component and the measurement cannot drift apart. */
  const trim = frame - drawn;
  const lead = key === 'middle-inset' || key === 'subhead' ? trim / 2 : trim;
  const isSubhead = !vertical && inset === 'subhead';

  const rule = (
    <span
      role={decorative ? 'presentation' : 'separator'}
      aria-orientation={decorative ? undefined : orientation}
      data-m3-divider={orientation + '-' + inset}
      data-m3-divider-role={decorative ? 'presentation' : 'separator'}
      style={{
        display: 'block',
        flexShrink: 0,
        backgroundColor: v.outlineVariant,
        width: vertical ? m.thickness : (length == null ? drawn : length),
        height: vertical ? (length == null ? drawn : length) : m.thickness
      }}
    />
  );

  if (isSubhead) {
    return (
      <div
        data-m3-divider-block="subhead"
        style={{
          width: frame,
          minHeight: m.subheadHeight,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: sp[1],
          paddingInline: m.subheadPadInline,
          ...style
        }}
        {...rest}
      >
        {/* A labelled separator: the label IS the separator's accessible name, so it is never
            decorative and never announced twice. */}
        <span
          role="separator"
          aria-orientation="horizontal"
          aria-label={subhead}
          data-m3-divider="horizontal-subhead"
          data-m3-divider-role="separator"
          style={{ display: 'block', width: drawn, height: m.thickness, backgroundColor: v.outlineVariant }}
        />
        <span aria-hidden="true" style={{ ...ts.bodyMedium, color: v.onSurfaceVariant }}>{subhead}</span>
      </div>
    );
  }

  return (
    <div
      data-m3-divider-block={orientation + '-' + inset}
      style={{
        boxSizing: 'border-box',
        display: 'flex',
        width: vertical ? m.thickness : frame,
        height: vertical ? frame : m.thickness,
        flexDirection: vertical ? 'column' : 'row',
        paddingTop: vertical ? lead : 0,
        paddingLeft: vertical ? 0 : lead,
        ...style
      }}
      {...rest}
    >
      {rule}
    </div>
  );
}

export default M3Divider;
