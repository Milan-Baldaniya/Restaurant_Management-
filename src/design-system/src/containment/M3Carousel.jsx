import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Carousel — component #6 of the Phase B rebuild.
   Kit page /Carousel/ (.fig, verified this run): 17 symbols —
     · 6 mobile layout symbols (hero, center-aligned hero, multi-browse, uncontained,
       multi-aspect ratio, FULL SCREEN)
     · 5 tablet layout symbols (no tablet full-screen exists — see #144)
     · 6 building blocks (General item + Multi-ratio items ×5)

   Carousel ITEMS ARE CONTENT, not variants. `items` is an array; the layout decides the size
   rhythm, never the item count. A carousel with eleven photos is one variant, not eleven.

   Rulings applied
   #61  the tablet hero and tablet center-aligned symbols are byte-identical to tablet multi-browse
        (all three: 600 × 220, 4 × 184 dp items). That collision is INCOMPLETENESS IN THE SOURCE, not
        a spec. Both tablet heroes are RECONSTRUCTED here from the measured mobile hero at the 600 dp
        breakpoint and tagged `source: 'reconstructed'`, which the proof prints per layout.
   #62  frame heights drift 220/221 between symbols. One height; the row is sized by its items.
   #63  full-screen is a SEPARATE COMPOSITION — see M3CarouselFullScreen.jsx. It is not reachable
        through this component's `layout` union, because it has no row, no rhythm and no gutters:
        412 × 892, one item, zero padding. Treating it as a sixth layout would put a full-bleed
        viewer behind the same props as a 220 dp shelf.
   #64  CORRECTED THIS RUN (#145). The five multi-aspect widths are not a geometric ramp — the five
        building blocks are named `Multi-ratio items/16:9`, `/4:3`, `/1:1`, `/3:4`, `/9:16`. They are
        ASPECT RATIOS AT A CONSTANT 204 dp HEIGHT: 204 × 16/9 = 362.7 ≈ 362.224, 204 × 1 = 204.001,
        204 × 3/4 = 153 ≈ 153.249. The 0.747 "ratio" is what an aspect ladder looks like from the
        side. Computing ratio × height survives a height change; a ramp does not.

   Reconstructed vs measured is a per-layout fact, exposed as `CAROUSEL_RHYTHM[...].source` so a
   consumer — or the proof board — can tell which numbers came from the file.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* Measured in the .fig this run. Everything else in this component resolves to a token: gap 8 =
   spacing 2, padding 8/16 = spacing 2 / spacing 4, sliver 56 = spacing 14, radius 28 = shape
   extra-large. These are the values with no token behind them. */
export const CAROUSEL_MEASURED = {
  itemHeight: 204,          // Building blocks/General item, 316 × 204
  itemWidth: 316,           // the block's own width — the uncontained default
  sliver: 56,               // hero's trailing item; spacing 14
  multiBrowseMobile: 188,   // 3 × 188 on a 412 frame — overflows, which is the point
  multiBrowseTablet: 184,   // 4 × 184 on a 600 frame
  frameMobile: 412,
  frameTablet: 600,
  fullScreenHeight: 892,    // the full-screen symbol's own height — a device page, not a row
  /* #145 — the multi-aspect ladder, in the order the layout places them. Widths come from
     ratio × itemHeight, so they follow the height instead of being transcribed. */
  aspectLadder: [16 / 9, 4 / 3, 1 / 1, 3 / 4, 9 / 16],
  aspectNames: ['16:9', '4:3', '1:1', '3:4', '9:16']
};

/* One row height for every layout (#62). */
const ROW_HEIGHT = CAROUSEL_MEASURED.itemHeight;

/* The dominant item's width is what the frame leaves after gutters, gaps and slivers — it is not a
   free-growing flex item, because items past the fold must keep the dominant width while sitting
   off-screen. On mobile hero the arithmetic is 412 − 32 − 8 − 56 = 316, which is exactly the
   measured width of Building blocks/General item: the block is 316 wide BECAUSE that is the hero's
   dominant slot. Gutter 16 = spacing 4, gap 8 = spacing 2. */
export function dominantWidth(frame, sliverCount) {
  const gutters = 16 * 2;
  const gaps = 8 * sliverCount;
  return frame - gutters - gaps - CAROUSEL_MEASURED.sliver * sliverCount;
}

/** #145 — width is the block's aspect ratio at the row's item height, not a transcribed number. */
function aspectWidths() {
  return CAROUSEL_MEASURED.aspectLadder.map((r) => Math.round(r * CAROUSEL_MEASURED.itemHeight * 1000) / 1000);
}

/* Size rhythm per layout × context.
   `basis` null means "grow to fill" — the dominant item. `source` records provenance. */
export const CAROUSEL_RHYTHM = {
  'hero|mobile': {
    source: 'measured',
    note: 'node 54490:25276 — dominant item then a 56 dp sliver. The dominant slot computes to 316, which is the general item block\u2019s own measured width.',
    widths: [dominantWidth(CAROUSEL_MEASURED.frameMobile, 1), CAROUSEL_MEASURED.sliver],
    repeat: 0
  },
  'hero|tablet': {
    source: 'reconstructed',
    note: 'DISCREPANCY 61 — the tablet hero symbol is identical to tablet multi-browse (4 × 184). Rebuilt from the mobile hero at 600 dp: dominant 504 + one 56 sliver.',
    widths: [dominantWidth(CAROUSEL_MEASURED.frameTablet, 1), CAROUSEL_MEASURED.sliver],
    repeat: 0
  },
  'center-aligned hero|mobile': {
    source: 'reconstructed',
    note: 'the symbol draws three equal 56 dp slivers, filling 216 of a 412 dp frame with no dominant item — the same incompleteness class as DISCREPANCY 61. Rebuilt as sliver · dominant · sliver.',
    widths: [CAROUSEL_MEASURED.sliver, dominantWidth(CAROUSEL_MEASURED.frameMobile, 2), CAROUSEL_MEASURED.sliver],
    repeat: 1
  },
  'center-aligned hero|tablet': {
    source: 'reconstructed',
    note: 'DISCREPANCY 61 — identical to tablet multi-browse in the file. Rebuilt as sliver · dominant · sliver at 600 dp.',
    widths: [CAROUSEL_MEASURED.sliver, dominantWidth(CAROUSEL_MEASURED.frameTablet, 2), CAROUSEL_MEASURED.sliver],
    repeat: 1
  },
  'multi-browse|mobile': {
    source: 'measured',
    note: 'node 53912:27490 — 3 × 188 on a 412 frame; the row deliberately overflows.',
    widths: [CAROUSEL_MEASURED.multiBrowseMobile, CAROUSEL_MEASURED.multiBrowseMobile, CAROUSEL_MEASURED.multiBrowseMobile]
  },
  'multi-browse|tablet': {
    source: 'measured',
    note: 'node 53912:27481 — 4 × 184 on a 600 frame.',
    widths: [CAROUSEL_MEASURED.multiBrowseTablet, CAROUSEL_MEASURED.multiBrowseTablet, CAROUSEL_MEASURED.multiBrowseTablet, CAROUSEL_MEASURED.multiBrowseTablet]
  },
  'uncontained|mobile': {
    source: 'measured',
    note: 'node 54577:26035 — items keep the block\'s own 316 dp width; the trailing item is clipped by the frame edge.',
    widths: [CAROUSEL_MEASURED.itemWidth, CAROUSEL_MEASURED.itemWidth, CAROUSEL_MEASURED.itemWidth]
  },
  'uncontained|tablet': {
    source: 'measured',
    note: 'same rhythm at 600 dp — uniform items running past the edge.',
    widths: [CAROUSEL_MEASURED.itemWidth, CAROUSEL_MEASURED.itemWidth, CAROUSEL_MEASURED.itemWidth]
  },
  'multi-aspect ratio|mobile': {
    source: 'computed',
    note: 'DISCREPANCY 145 — five blocks at 16:9 · 4:3 · 1:1 · 3:4 · 9:16, each ratio × the 204 dp item height. Reproduces the file\u2019s 362.224 / 204.001 / 153.249 without transcribing them.',
    widths: aspectWidths()
  },
  'multi-aspect ratio|tablet': {
    source: 'computed',
    note: 'DISCREPANCY 145 — the same aspect ladder at 600 dp; the ratios do not change with the frame.',
    widths: aspectWidths()
  }
};

export const CAROUSEL_LAYOUTS = ['hero', 'center-aligned hero', 'multi-browse', 'uncontained', 'multi-aspect ratio'];

const CAROUSEL_DEFAULT_ITEMS = [
  { label: 'Rock climbing', supportingText: 'Mountain trail' },
  { label: 'Kayaking', supportingText: 'River bend' },
  { label: 'Snorkelling', supportingText: 'Coral bay' },
  { label: 'Trail running', supportingText: 'Ridge path' },
  { label: 'Camping', supportingText: 'Pine hollow' }
];

/** One media item. The scrim + text overlay is the kit's `propVisible` state on the general item. */
export function M3CarouselItem({ item, width, grow, showText, src, style, ...rest }) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, v = theme.vars.palette.m3;
  const scrim = v.scrim || v.shadow;
  return (
    <div
      role="listitem"
      aria-label={item.label}
      style={{
        position: 'relative',
        flexGrow: grow ? 1 : 0,
        flexShrink: 0,
        flexBasis: grow ? 0 : width,
        minWidth: grow ? CAROUSEL_MEASURED.sliver : undefined,
        maxWidth: grow ? undefined : width,
        height: '100%',
        overflow: 'hidden',
        borderRadius: theme.m3.shape.extraLarge,
        backgroundColor: v.surfaceContainerHigh,
        backgroundImage: src ? 'url(' + src + ')' : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        scrollSnapAlign: 'start',
        ...style
      }}
      {...rest}
    >
      {showText && (
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          gap: sp[1],
          padding: sp[4],
          boxSizing: 'border-box',
          /* The kit bakes rgba(0,0,0,.5); the token equivalent is the scrim role at 50%, so the
             overlay re-themes with the scheme instead of staying a fixed black. */
          backgroundImage: 'linear-gradient(180deg, transparent 0%, color-mix(in srgb, ' + scrim + ' 50%, transparent) 100%)'
        }}>
          <span style={{ ...theme.typography.titleMedium, color: v.inverseOnSurface, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>
          <span style={{ ...theme.typography.labelSmall, color: v.inverseOnSurface, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.supportingText}</span>
        </div>
      )}
    </div>
  );
}

export function M3Carousel({
  layout = 'hero',
  context = 'mobile',
  items = CAROUSEL_DEFAULT_ITEMS,
  showText = true,
  label = 'Featured',
  itemSrc,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing;
  const rhythm = CAROUSEL_RHYTHM[layout + '|' + context] || CAROUSEL_RHYTHM['hero|mobile'];
  const widths = rhythm.widths;
  /* The rhythm decides how many size slots there are; content decides how many items. Items past the
     defined slots repeat the DOMINANT slot (`repeat`, defaulting to the last) — repeating a trailing
     sliver instead would let a five-item hero fit inside the frame and stop being a carousel. */
  const repeatIndex = rhythm.repeat == null ? widths.length - 1 : rhythm.repeat;
  const slot = (i) => (i < widths.length ? widths[i] : widths[repeatIndex]);

  return (
    <div
      role="group"
      aria-label={label}
      aria-roledescription="carousel"
      data-m3-carousel={layout}
      data-m3-context={context}
      data-m3-source={rhythm.source}
      data-m3-scroller="self"
      style={{
        position: 'relative',
        width: '100%',
        height: ROW_HEIGHT + sp[2] * 2,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: sp[2],
        paddingBlock: sp[2],
        paddingInline: sp[4],
        overflowX: 'auto',
        overflowY: 'hidden',
        scrollSnapType: 'x mandatory',
        scrollbarWidth: 'none',
        ...style
      }}
      {...rest}
    >
      <div role="list" style={{ display: 'contents' }}>
        {items.map((item, i) => (
          <M3CarouselItem
            key={item.label + i}
            item={item}
            width={slot(i)}
            grow={slot(i) == null}
            showText={showText}
            src={itemSrc}
          />
        ))}
      </div>
    </div>
  );
}

export default M3Carousel;
