# Research notes, 2026-12-05

Four parallel researchers (motion and 3D; haptics, Indian devices and Indic text; references and market; architecture) for the Restonu home page. Facts are from primary pages unless marked (U) unverified. Re-check anything older than about six months before relying on it.

## Browser support (MDN browser-compat-data 8.1.12, web-features 3.49.0; stable: Chrome 158, Firefox 161, Safari 27.2, Samsung 31)

| Feature | Chrome/Edge | Samsung | Safari | Firefox | Status |
|---|---|---|---|---|---|
| Scroll-driven animations (`animation-timeline`, `animation-range`) | 115 | 23 | 26.0 | 159 | Baseline since 2026-10-27 |
| View Transitions, same-document | 111 | 22 | 18 | 144 | Baseline (2025-10-14) |
| Cross-document view transitions | 126 | 28 | 18.2 | 162 beta | not Baseline: enhancement only |
| `linear()` easing | 113 | 23 | 17.2 | 112 | Baseline |
| `@starting-style` | 117 | 24 | 17.5 | 129 | Baseline |
| `content-visibility` | 85 | 14 | 18 | 125 | Baseline (2025-09) |
| `scrollsnapchange`/`scrollsnapchanging` | 129 | 28 | no | no | Chromium only: use `scrollend` or IntersectionObserver |
| `::scroll-marker`, `::scroll-button`, scroll-state queries, `animation-trigger` | yes (135-146) | partly | no | no | Chromium only: extras |
| `sibling-index()` | 138 | 30 | 26.2 | 154 | too new: set `--i` at SSR |

Known traps: Safari 26.0-26.3 ran scroll-driven animations without threading (fixed in 26.4; 26.5 fixed the `scroll` range name and `animation-play-state`); `overflow: hidden` makes the nearest scroller; `content-visibility: auto` needs `contain-intrinsic-size`; Safari has no `requestIdleCallback`; UC 15.5 fails container queries and view transitions, so it is pre-Chromium-115 (U).

## Libraries (sizes gzip, measured or from docs)

- **Motion 15.0.1** (MIT): `animate` mini 3.2 KB, hybrid 22 KB, `scroll()` 3.8 KB, `inView` 0.5 KB; peers React ^18 || ^19. Optional; not needed for v1.
- **GSAP 3.15.1**: free for everyone including commercial use since 2025-04-30 (Webflow terms; forbids tools that compete with Webflow's no-code animation builder, irrelevant here); core 28.4 + ScrollTrigger 18.0 = 46.4 KB. ScrollTrigger pins with `position: fixed` plus a spacer; `normalizeScroll` forces scrolling onto the JS thread. Not needed.
- **Lenis 1.3.30** (6.3 KB): touch smoothing off by default; no CSS scroll-snap support; capped at 60 fps in Safari and 30 fps in Low Power Mode; scroll-jacking is a vestibular risk. Skip.
- **Lottie/dotLottie/Rive:** lottie-web 46-76 KB; dotLottie 31 KB JS + 492 KB WASM; Rive canvas-lite 128 KB + 377 KB WASM. A QR animation does not justify them.
- **three** 195 KB full / ~118-125 KB tree-shaken minimal; **R3F 9 + drei 10 need React >= 19** (this project is on 18); OGL 12-29 KB; `<model-viewer>` 289 KB; Spline 282 KB runtime / 983 KB viewer; Babylon 1.86 MB; PlayCanvas 730 KB. "CSS delivers about 90% of the look." Chrome keeps 16 live WebGL contexts; Android `MAX_TEXTURE_SIZE` >= 4096 on all, >= 8192 on 79%.
- Material 3 Expressive spring tokens (damping ratio / stiffness): spatial fast 0.6/800 (9.5% overshoot), default 0.8/380 (1.5%, settles ~0.30 s), slow 0.8/200; effects 1.0/3800, 1600, 800 (no overshoot); Standard spatial default 0.9/700 (0.15%). `m3-motion.js` already samples these into CSS `linear()`.

## Performance facts

- Lighthouse mobile default: Moto G Power 2022, 4x CPU, 150 ms RTT, 1,638 Kbps; score 0.9 at LCP 2.5 s and TBT 200 ms, 0.5 at 4 s and 600 ms. Weights: FCP 10, SI 10, LCP 25, TBT 30, CLS 25.
- LCP candidates are `<img>`, `<video>` poster, CSS `url()` backgrounds and text; **canvas/WebGL is not one**. A healthy LCP splits ~40% TTFB, <10% load delay, ~40% load duration, <10% render delay.
- AVIF can decode much slower than WebP on phones (Meta measured +328% in an iOS rollout): use WebP with alpha for cut-outs and test AVIF before using it. Animated alpha video: VP9 WebM 1.1 MB, HEVC 3.4 MB, animated AVIF 504 KB (one sample); iOS Low Power Mode blocks autoplay; a `<video>` poster counts as an LCP candidate.
- Pre-render rather than render live where an object does not need to react to the visitor.

## Accessibility

WCAG 2.2: 2.2.2 pause/stop/hide (auto motion > 5 s), 2.3.3 animation from interactions (AAA, parallax), 2.5.7 dragging alternatives (AA), 2.5.8 target size (AA, 24 px; we use 44), 2.4.11 focus not obscured (AA), 2.5.4 motion actuation (gyro). Reduced motion keeps opacity and colour changes and drops pins, tilt, 3D and parallax. Carousel: W3C APG pattern.

## References studied

- **Owner's references:** three Pinterest pins (an AI-made "menu to 3D" video, "ROSSO / The Ingredient Ballet", "WAKE THE BEANS": cream paper, giant serif, one hero object exploded into floating parts, hairline callouts; concept videos, not real sites); two Dribbble shots ("Ramen Restaurant 3D Carousel Website UI Concept", "Restaurant 3D Animation": blocked to bots, not seen; the genre is a ring of cut-out bowls in perspective, the active one large on a circle, big type behind; the second is probably a Blender loop).
- **RasoiDesk** (rasoidesk.in): Surat billing/POS, QR ordering one of ~20 "aur bhi" items, Rs 12,000 one-time licence, Hinglish and WhatsApp-first, ~8 KB JS, mascot, scarcity widget, one testimonial, static screenshots, orange `#F2500F`; Lighthouse mobile 82 / LCP 3.6 s. **Petpooja**: English-only, contact-us pricing, no clickable live demo; Lighthouse 56 / LCP 8.9 s / 1,291 KB JS. DotPe: segment tabs and a callback form, no WhatsApp CTA.
- Other studied pages: Owner.com (personalised hook, proof wall), Sunday ("One table. Three personas"), Square for Restaurants, Linear (restraint, real UI), Menu Tiger (printable table-tent templates as a lead magnet), Awwwards food sites (Blender assets plus scroll chapters; charm costs accessibility, scores 6.6-7.6).
- **Slop clichés:** purple/indigo gradient, glow orbs, gradient text, glass cards, three-column icon grids, uniform bento, floating UI chips and "New" badges, fake stats/logo walls/testimonials, uppercase tracked micro-labels, pulsing dots, scarcity counters, default-number calculators.

## Positioning and claims (India)

- Aggregator commission is quoted at 18-25% plus GST (effective 26-41%) in vendor blogs, not by Zomato/Swiggy; Restonu is dine-in, so it does not headline "cut commission".
- DPDP Act 2023: Rules notified Nov 2025; core duties around May 2027. For a lead form: plain-language notice (purpose, withdrawal, contact), unticked consent for calls/WhatsApp, collect only name, phone, restaurant, city. Not legal advice: the owner gets it checked.
- Price anchors (not used on the page by owner decision): EatPe free + Rs 99-299/month, Vsite Rs 399-899, RasoiDesk Rs 12,000 once, Petpooja contact-us. A free watermarked QR menu is table stakes.
- **Do not claim:** customer counts, logos or testimonials; sales uplift %; "0% commission"; "GST compliant" (say "invoice with GST breakup" only after the owner or a CA confirms); offline use; "AI-accurate" translation (the owner can edit); printing savings in rupees; uptime/SLA; competitor comparisons; Zomato/Swiggy integration; online UPI payments (the cart only offers Cash or UPI and says "You pay at the counter. Nothing is charged online").

## Assets and licences

- Background removal for demo dish photos: BRIA RMBG 1.4/2.0 is CC BY-NC (not for commercial use); `@imgly/background-removal` is AGPL; remove.bg's API moved to Leonardo.ai (service closed 2026-12-01 (S)); BiRefNet is MIT per its model card (training-data terms unread); U2-Net/IS-Net code Apache-2.0 (weights unstated); MODNet is portrait-only. Photoroom API ~$0.02 per image as a fallback.
- Poly Haven is CC0; Kenney food kit CC0 (stylised, clashes with photographs); Sketchfab: CC0 no credit, CC-BY credit, NC/ND not usable. Blender renders belong to the renderer. AI-generated dishes risk style drift and misleading food: not used.
