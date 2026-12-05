---
name: immersive-web
description: Smooth scroll motion, CSS 3D objects and haptic (vibration) feedback for Restonu pages that must stay fast on low-end Android in India and must not look like template slop. Use when a screen needs scrollytelling, a pinned or sticky story, a 3D or coverflow carousel, tilt or parallax, a hero scene, a shared-element transition or vibration feedback; also when someone asks for GSAP, Lenis, three.js, react-three-fiber, Lottie, Rive or Spline. Load it after the unslop Direction for the screen has been approved.
---

# Immersive web (Restonu)

> **Scope note (2026-12-05):** the hard rules below are the research base for product screens. For the public website (`/`) the owner lifted the "no parallax / no ambient motion / no GSAP, Lenis, three.js, Lottie" restrictions and asked for quality before performance: follow `.agents/rules/design-site.md` and the skill `restonu-site-craft` there. Still true everywhere: content works without JS, reduced motion is a path (not a switch-off), Hindi/Gujarati text is DOM text, haptics only through `src/lib/haptics.ts` with a visual twin.

Built from a deep-research pass on 2026-12-05 (sources and numbers: `references/research-2026-12.md`). It decides **how** motion, 3D and
haptics are built here. `unslop` decides **whether and what**: run its audit and get the Direction approved first
(`.agents/rules/design-unslop.md`; the places where this skill relaxes an unslop default are in `.agents/rules/design-immersive.md`).

## Order of work

1. unslop audit and Direction, approved by the user.
2. Choose the tier and the budget (`references/budgets-india.md`) and write them down.
3. Content first (it must work with no JavaScript), then the motion layer, then 3D, then haptics.
4. Prove it: the checklist at the end, and a real phone.

## Tiers (a page chooses one at runtime, and only ever steps down)

| Tier | When | What the visitor gets |
|---|---|---|
| **static** | reduced-motion, no JS, `saveData`, `effectiveType` 3g or lower, `deviceMemory` <= 2, FPS probe < 40, Opera Mini/UC-class browsers | All content, still posters, stacked steps, a 1 ms crossfade. No sticky pin, no 3D, no tilt |
| **lite** | FPS probe 40-55, or a coarse pointer with <= 4 cores or <= 4 GB | CSS reveals (opacity + translate), sticky story with crossfades, flat coverflow (scale/opacity), haptics |
| **full** | everything else | CSS 3D (tilt <= 4 degrees, coverflow), scroll-scrubbed story, spring-driven objects |

Signals, in order of trust: `prefers-reduced-motion` (reliable) > an FPS probe (the only cross-browser one: median of rAF deltas for
0.5-0.8 s *after idle*, never during load, cached in sessionStorage) > `deviceMemory`, `navigator.connection` (Chromium only, coarse) >
`hardwareConcurrency` (weak). `prefers-reduced-data` ships nowhere; `saveData` is rarely true (Chrome removed Lite mode in 2022).
Never *raise* a tier from a probe; the default is `full` and the probe can only lower it.

## Hard rules

1. **Content first.** Everything a visitor needs is in the server HTML. Hidden initial states exist only under `html.js` and `prefers-reduced-motion: no-preference`, so nothing stays invisible without JS.
2. **Motion tokens only.** `springTiming`, `springTransition`, `effectsTransition`, `spatialTransition` from `src/design-system/src/foundations/m3-motion.js` (they turn Material spring tokens into CSS `linear()`). No literal `ease`/`200ms`. Springs are for time-based triggers; **scrub with `linear`**. Overshoot only on physical objects; text and chrome use effects springs.
3. **`transform` and `opacity` only.** Never animate width, height, top, left, filter or blur.
4. **No scroll-jacking.** No Lenis, ScrollSmoother, drei `ScrollControls`, GSAP `normalizeScroll`, wheel hijacking. Native scroll always.
5. **No ambient motion.** No loops, no auto-rotate, no idle drift, no parallax on everything. Motion answers the visitor (scroll, drag, tap, tilt) or plays once with a replay control. The one exception: a tilt of **<= 4 degrees** on a single hero object (owner ruling).
6. **CSS first for scroll.** Scroll-driven animations (`animation-timeline: view()/scroll()`) behind `@supports (animation-timeline: view())` and `no-preference`. Step state (which chapter) comes from IntersectionObserver and `data-story-step`. No JS polyfill on lower tiers. Chromium-only features (`scrollsnapchange`, `::scroll-marker`, scroll-state queries, `animation-trigger`) are extras, never the only mechanism.
7. **3D is CSS 3D made of real product objects** (phone with live UI, QR tent, kitchen ticket, dishes). At most ~10 composited layers, `will-change` only while animating, no `filter`, `mask-image`, `clip-path`, `opacity < 1`, `contain: paint` or `overflow` other than visible/clip on a `preserve-3d` ancestor, no `drop-shadow`/`backdrop-filter` on 3D items (bake shadows into the image or use a radial-gradient ellipse). No three.js, Spline, Lottie, dotLottie or Rive on the critical path. WebGL is a lazy, separately budgeted tier-H extra that needs the owner's approval.
8. **Hindi and Gujarati text is always DOM text.** Never WebGL/SDF/MSDF/canvas text. Display line-height >= 1.35 (Devanagari ink rises ~0.45 em above the ascent line), body 1.6-1.7; reveal masks keep >= 0.5 em of top padding. Reveal by word or line; **no per-letter, typewriter or SplitText on `[lang=hi|gu]`** (conjuncts break); `letter-spacing: 0`, no `text-transform`. See `references/budgets-india.md`.
9. **The LCP element is an `<img>` or text**, never a canvas: `fetchpriority="high"` (Next `priority`), <= 80 KB, with a reserved box (no CLS). Lazy-load everything below the first screen; the 3D/phone island mounts after idle and near the viewport.
10. **Haptics only through `src/lib/haptics.ts`**, and every haptic has a visual twin (silent mode, Battery Saver and iOS all drop them). See `references/haptics.md`.
11. **Accessibility (WCAG 2.2):** auto motion longer than 5 s needs pause/stop (2.2.2); parallax and tilt can be switched off (2.3.3); a dragged carousel also has buttons (2.5.7); targets >= 44 px here (2.5.8); sticky layers must not hide focus, so use `scroll-padding` (2.4.11). Carousel follows the APG pattern (`aria-roledescription="carousel"`, native prev/next, no auto-rotate). The pinned story keeps DOM order = reading order with real headings; no `aria-live` on scroll.
12. **Reduced motion is not no motion.** Keep opacity and colour changes (effects springs, no overshoot); drop pins, tilt, 3D and parallax; show stacked static steps.

## Where things live

- Motion tokens and spring solver: `src/design-system/src/foundations/m3-motion.js`.
- Haptics: `src/lib/haptics.ts` and `src/lib/useHaptics.ts`. The motion-tier hook (static / lite / full, `window.__RESTONU_MOTION_TIER__`) and the first home page were removed on 2026-12-05 (the owner did not like that design); they are in git at commit `93021aa` (`src/components/landing/`) to reuse or rebuild.
- Recipes with the caveats and fallbacks: `references/recipes.md`.
- Budgets, floor device, throttling profiles, Indian device and network facts: `references/budgets-india.md`.
- Haptic patterns, gating, iOS strategy, testing: `references/haptics.md`.
- The measured baseline and the gates for the home page: `docs/09-website.md`.

## Checklist before saying "done"

- [ ] Works with JavaScript disabled (SSR content, links, one `<h1>`), and in the **static** tier (`window.__RESTONU_MOTION_TIER__ = 'static'`).
- [ ] 360, 390, 768 and 1280 px in English, Hindi and Gujarati: no horizontal overflow, no clipped headline (compare `scrollHeight` to `clientHeight`), 44 px targets, axe clean in light and dark.
- [ ] `prefers-reduced-motion: reduce`: no sticky pin, no 3D transforms, durations 1 ms, zero haptics.
- [ ] Haptics stubbed in Playwright (`addInitScript` recorder): the right pattern per event, zero calls when the toggle is off or the tier is static.
- [ ] Lighthouse mobile (4x CPU, slow 4G) against the gates in `docs/09-website.md`; `node scripts/check-landing-budget.mjs`; no `three`/WebGL bytes in the first load.
- [ ] A real Android phone (and one low-end if you have it); a link opened from WhatsApp; Hindi and Gujarati on screen.
- [ ] Recorded the numbers (before and after) in the commit message or `docs/09-website.md`.
