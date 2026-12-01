# Loading indicator & progress indicators — variants

Enumerated: **14** symbols · frame `58005:8551` · symbols `8556…8601` · receipt `verifyLoadingIndicator()`
Rendered: **14** — the whole set. **NOT sliced**: this family is motion-defined, and
`library/VARIANT-POLICY.md` exempts loading, animation, motion, graphics and physics from VS.

## Linear progress — the second set in this family (also whole)

Enumerated: **36** symbols · frame `58005:7966` · `7998…8426` · receipt `verifyLinearProgress()` ·
rendered 36.

**Axis: Type (Flat / Wave)** — changes the active indicator's drawing only: a rounded bar vs the kit's
wave tile (verbatim path per thickness × wavelength, alternate tiles mirrored). Track, stop, layout
identical.

**Axis: Thickness (4 / 8 dp)** — track h 4 r 8 vs h 8 r 3; stop radius full vs 3; wave stroke weight
comes with the tile path. Frame stays 404 × 12.

**Axis: Progress (0/10/20/50/80/100)** — active = P/100 × (content − 4); at 0 there is no active
region and the track spans the full frame with no side padding; at 100 the active fills the frame and
track + stop disappear; between, the frame pads 2 per side and the track region's own 6 dp inline
padding is the gap.

**Axis: Step (0/1/2)** — NOT sizes: the indeterminate sweep's keyframes (lead/active 0/0 →
46.229/120.597 → 86.428/241.194 of 404). `step` pins a frame exactly; omit `value` and `step` for the
live sweep, which interpolates through those same fractions. Reduced motion holds Step 1.

**Illegal in the kit:** no color axis, no height axis, no vertical orientation, no buffer/secondary
value. The circular indicator (nodes 8460…8547) is a separate component with DIFFERENT progress stops
(30, not 20).

## Circular progress — the third set (also whole)

Enumerated: **32** symbols · `8460…8547` · receipt `verifyCircularProgress()` · rendered 32.

**Axis: Type (Flat / Wave)** — a smooth arc vs the kit's scalloped wavy ring. Every arc is the file's
own drawing (45 copied SVGs + 5 transcribed inline paths), so the wave geometry is never approximated.

**Axis: Thickness (4 / 8 dp)** — with Type, it also sets the FRAME: flat-4 → 40, flat-8 → 44,
wave-4 → 48, wave-8 → 52. Four combos, four boxes — the file's own sizes.

**Axis: Progress (0/10/30/50/80/100)** — note **30**, not the linear set's 20 (#191). Each stop renders
its symbol's artwork at the measured placement. `value` accepts ONLY these stops; anything else snaps
to the nearest with a console warning — the kit draws no intermediate circular arcs, and inventing them
would violate G7. Continuous values belong to the linear indicator.

**Axis: Step (1/2)** — the indeterminate BREATH's calibration points: S1's arc subtends 36° (the P10
arc), S2's 180° (the P50 arc). Indeterminate is real physics, not frame-swapping (#284): the head and
tail angles advance alternately on the emphasized curve so the sweep oscillates continuously between
36° and 180° while the arc precesses — drawn by clipping the file's own full rings (P100 active, P0
track) with an animated sector, so every pixel is still the kit's. `step` pins a frame exactly;
reduced motion holds Step 1.

**Illegal in the kit:** no Step 0 (the linear set has it; circular does not), no color axis, no size
axis beyond the four boxes, no determinate wave motion.

---

# Loading indicator — axes

## Axis: Steps (7 values)

The kit's `Steps=1…7` are not a count of anything at runtime — they are the seven **shapes** the
indicator morphs through, each pinned as its own symbol so the sequence can be inspected frame by frame.

| value | shape (as drawn in the file) | viewBox | size | offset in the 38 box | corner clip |
|---|---|---|---|---|---|
| 1 | 12-point cog star | 0 0 33 34 | 33 × 34 | 2.5, 2 | — |
| 2 | soft heptagon | 0 0 34 33.575 | 34 × 33.575 | 2, 2.2 | 8 |
| 3 | pentagon | 0 0 34 32 | 34 × 32 | 2, 2.5 | — |
| 4 | tilted squircle | 0 0 30 30 | 30 × 30 | 4, 4 | — |
| 5 | 8-point star | 0 0 34 34 | 34 × 34 | 2, 2 | — |
| 6 | four-lobed clover | 0 0 28 28 | 28 × 28 | 5, 5 | — |
| 7 | slanted oval | 0 0 30 30 | 30 × 30 | 4, 4 | 6 |

Every path is transcribed verbatim into `src/communication/m3-loading-shapes.js` (G7). Sizes and offsets are
**per shape** — there is no single rule; G3 measures each one against the file.

Composition with the other axis: none. Shape geometry is byte-identical across `Show container` —
verified by reading both symbols of steps 1, 4, 5 and 7.

## Axis: Show container (2 values)

| value | what it changes |
|---|---|
| False | no disc; the shape is painted `primary` |
| True | a 48 dp `primary-container` disc behind the shape; the shape becomes `on-primary-container` |

It changes **nothing else** — L1 asserts exactly that (same path, different disc + ink), so a future
edit that quietly resized the shape under one axis value fails the board.

## Not a variant: the animation

The seven symbols are frames of one continuous behaviour, so the component's default is to **animate**,
and a pinned `step` is the escape hatch for specimens and stills:

- `<M3LoadingIndicator />` → morphs 1 → 2 → … → 7 → 1, rotating one full turn per cycle.
- `<M3LoadingIndicator step={4} />` → holds symbol `58005:8577` / `8580`, exactly as the file draws it.
- The morph is a **real path interpolation** (96 resampled points per shape, Catmull-Rom outline), not
  a cross-fade and not a swap — MO2 fails if any sampled frame equals one of the seven paths.
- Timing: `extraLong2` (800 ms) per step, `emphasized` easing — motion tokens, no literals.
- `prefers-reduced-motion: reduce` → no rAF loop at all; the indicator holds one static shape.
  `reducedMotion={false}` is an explicit override that exists so a proof board can exercise the engine
  in an environment that reports `reduce`; product code never passes it.

## Semantics

`role="progressbar"` with an accessible name and **no** `aria-valuenow` — it is indeterminate by
definition. The artwork is `aria-hidden` and holds nothing focusable (A1/A2, C10).

## Illegal in the kit

There is no size axis (the file draws one size, 48), no colour axis, no determinate mode, and no
`Steps=0`. A caller wanting determinate feedback uses the progress indicators, not this component.
