import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3CarouselItem, CAROUSEL_MEASURED } from './M3Carousel.jsx';
import { M3IconButton } from '../actions/M3IconButton.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3CarouselFullScreen — ruling #63: full-screen is its OWN COMPOSITION, not a carousel layout.

   The .fig has exactly one full-screen symbol, `Context=Mobile, Layout=Full screen`
   (node 54577:26118): 412 × 892, ONE item, gap 8, and — unlike every other carousel symbol — no
   padding at all. There is no tablet full-screen (#144). Referenced as visual only: the frame shows
   the surface, not the behaviour, so the dismissal, paging and counter below are built from the
   composition's requirements rather than transcribed.

   Why it is not a `layout` value on M3Carousel: it shares none of the row's mechanics. No gutters,
   no size rhythm, no partial trailing item, one item per page rather than many per view, and it owns
   a dismissal affordance and a page counter that a 220 dp shelf must never have. Putting it behind
   the same props would let `layout="full-screen" context="tablet"` compile into something the design
   system does not define.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

const FULLSCREEN_DEFAULT_ITEMS = [
  { label: 'Rock climbing', supportingText: 'Mountain trail' },
  { label: 'Kayaking', supportingText: 'River bend' },
  { label: 'Snorkelling', supportingText: 'Coral bay' }
];

export function M3CarouselFullScreen({
  items = FULLSCREEN_DEFAULT_ITEMS,
  index = 0,
  showText = true,
  itemSrc,
  onDismiss,
  onIndexChange,
  label = 'Photos',
  height = CAROUSEL_MEASURED.fullScreenHeight,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, v = theme.vars.palette.m3;
  const scrim = v.scrim || v.shadow;
  const current = Math.min(Math.max(index, 0), items.length - 1);

  return (
    <div
      role="group"
      aria-label={label}
      aria-roledescription="carousel"
      data-m3-carousel="full-screen"
      data-m3-context="mobile"
      data-m3-source="composition"
      data-m3-scroller="child"
      style={{
        position: 'relative',
        width: '100%',
        height: height,
        overflow: 'hidden',
        backgroundColor: v.surfaceContainerLowest,
        ...style
      }}
      {...rest}
    >
      {/* One item per page. No gutters, no rhythm — the item is the surface. */}
      <div
        role="list"
        data-m3-scroller="inner"
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          gap: sp[2],
          overflowX: 'auto',
          overflowY: 'hidden',
          scrollSnapType: 'x mandatory',
          scrollbarWidth: 'none'
        }}
      >
        {items.map((item, i) => (
          <M3CarouselItem
            key={item.label + i}
            item={item}
            grow
            width={null}
            showText={showText}
            src={itemSrc}
            style={{ flexBasis: '100%', minWidth: '100%', borderRadius: 0 }}
          />
        ))}
      </div>

      {/* Dismissal — the affordance that makes this a viewer rather than a shelf. */}
      <div style={{ position: 'absolute', top: sp[2], left: sp[2] }}>
        <M3IconButton
          generation="standard"
          size="sm"
          icon="Close"
          label="Close"
          onClick={onDismiss}
          style={{ color: v.inverseOnSurface }}
        />
      </div>

      {/* Page counter — full-screen paging is discrete, so the position must be stated. */}
      <div style={{
        position: 'absolute',
        top: sp[4],
        right: sp[4],
        paddingInline: sp[3],
        paddingBlock: sp[1],
        borderRadius: theme.m3.shape.full,
        backgroundColor: 'color-mix(in srgb, ' + scrim + ' 50%, transparent)',
        color: v.inverseOnSurface,
        ...theme.typography.labelMedium
      }}>
        {current + 1} / {items.length}
      </div>
    </div>
  );
}

export default M3CarouselFullScreen;
