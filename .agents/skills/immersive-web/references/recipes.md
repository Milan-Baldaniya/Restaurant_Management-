# Recipes (outlines, with the caveat and the fallback of each)

All of these are gated by `@supports` or a feature check, run under `prefers-reduced-motion: no-preference`, and have a **static** version. Springs come from `m3-motion.js`; scrubbed (scroll-linked) animation uses `linear` easing.

## 1. Pinned story: one phone, many screens
- `.story { height: calc((n + 1) * 100svh); view-timeline: --story block; }` and `.pin { position: sticky; top: 0; height: 100svh; overflow: clip; }`.
- Each screen: `animation: in linear both; animation-timeline: --story; animation-range: contain a% contain b%`. Declare `animation-timeline` **after** the `animation` shorthand; `animation-duration: auto`.
- **Which chapter is current is state, not animation:** an IntersectionObserver on the chapter text blocks writes `data-story-step` and React swaps the phone's screen; CSS only animates the continuous part (rotation, offset, progress). Tests read `data-story-step`.
- Caveats: an `overflow: hidden` ancestor becomes the "nearest scroller" and breaks both sticky and `view()` (use `overflow: clip`); use `svh` (`dvh` jumps with the URL bar); keep two screens visible at most; images <= 750 px wide; `scroll-padding` so a sticky layer never hides focus.
- Fallback: without SDA, no scrub, only step transitions (spring `linear()` crossfades). Static tier: no pin; one static phone per step, stacked.

## 2. 3D coverflow of dishes
- Container: `scroll-snap-type: x mandatory`; items `scroll-snap-align: center; scroll-snap-stop: always`; `perspective` on **each item**, not on the scroller; per-item `view-timeline` on the inline axis; transform the inner `<img>`, never the scroll item (transforms change scroll geometry).
- Real prev/next buttons call `scrollBy`; the active index comes from `scrollend` (Baseline) or IntersectionObserver, **not** `scrollsnapchange` (Chromium only). A `tick` haptic on a settled snap, only after the visitor has tapped something.
- Cylinder variant: `rotateY(i * 360 / n) translateZ(r)`, n <= 8. Semantics: region with `aria-roledescription="carousel"`, slides labelled "n of m", no auto-advance.
- Fallback: a flat scroll-snap list with scale/opacity (lite) or a plain list (static).

## 3. Phone and tent as 3D objects
- Tilt <= 4 degrees from pointer (`(hover: hover) and (pointer: fine)`, two CSS variables updated in rAF) or, on touch, from `DeviceOrientation` **only after an explicit button** (iOS needs `DeviceOrientationEvent.requestPermission()` from a gesture over HTTPS; Chrome added `requestPermission()` in 152). Off under reduced motion; there is a way to switch it off (WCAG 2.5.4).
- The live DOM goes inside as one **flat** child; Chrome rasterises the layer then samples it in perspective, so text softens with angle. `will-change: transform` freezes the raster scale: set it only around an animation.
- QR tent: two faces plus a base, QR as inline SVG (scannable, pointing at the demo menu). Layer memory ~ W x H x DPR^2 x 4 bytes (a 300x620 phone is ~2.3 MB at DPR 1.75).
- `preserve-3d` is flattened by `overflow` other than visible/clip, `opacity < 1`, `filter`, `clip-path`, `mask-image`, `mix-blend-mode`, `isolation`, `contain: paint`. The kitchen ticket has a mask (its torn edge), so it is a leaf plane, never an ancestor of `preserve-3d` children.

## 4. Staggered reveal
- IntersectionObserver adds `.in`; the transition uses the spatial spring `linear()` for transform and the effects spring for opacity; `transition-delay: calc(var(--i) * 50ms)` with `--i` set at SSR (`sibling-index()` is too new).
- Hide initial states only under `html.js` and `no-preference`. Once only; no re-trigger on scroll up.

## 5. Shared-element transition (card to demo)
- `document.startViewTransition(() => update())` with a unique `view-transition-name` on at most three elements and a synchronous callback; check `document.startViewTransition` exists. Fallback: instant swap. Reduced motion: crossfade only. A duplicate `view-transition-name` silently skips the transition.

## 6. Animated QR "scan" moment
- Inline SVG QR, corner brackets scaling in on a spring, a scan line moving with `translateY`, then a crossfade to the menu screen. Triggered once (IntersectionObserver or a tap) with the `success` haptic on the tap. No Lottie (dotLottie is ~0.5 MB of WASM). Reduced motion shows the end state.

## 7. Scroll-linked hero depth (only if the owner asks for it)
- Two or three layers on `animation-timeline: scroll(root)`, transform only, amplitude <= 6-8% of the viewport, `linear`, gated by `@supports` and `no-preference`; no `background-attachment: fixed`. Remember the owner ruling: no ambient parallax by default.

## 8. Number counters (not used on the home page: no invented statistics)
- `@property --n { syntax: '<integer>'; initial-value: 0; inherits: false }` plus `counter-reset` and `::after { content: counter(n) }`; the real number stays as text for screen readers; `font-variant-numeric: tabular-nums`; static tier shows the final number.
