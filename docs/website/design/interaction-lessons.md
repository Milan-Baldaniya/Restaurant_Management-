# Interaction lessons (jelly lab v1 review + the owner's v2 feedback, 2026-12-05)

Apply these to every control on the public site (`/`). Sources: an independent four-angle review of the first jelly lab (19 findings, 12 confirmed, `../research/workflow-scripts/review-jelly-lab.js`) and the owner's own feedback after trying it on his phone (D-15, D-16). Jelly is for the marketing site ONLY: `src/site/motion/` and `src/app/(site)/`; nothing outside them may import it (`tests/unit/site-isolation.test.mjs` fails otherwise).

## What the owner asked for (v2)
1. **Scope (D-15):** jelly only on the marketing site at "/", never on the admin, kitchen, guest menu or any product screen. And only where it matters: cards the visitor can touch, the main call-to-action buttons, one hero object. Small controls (switches, chips, steppers, links) get a plain quick press, nothing else.
2. **The shape sits on its bottom edge (D-16).** The old lab scaled from the centre, so the whole box shrank and lifted. In v2 the wobbling element has `transform-origin: 50% 100%`: the bottom stays exactly where it is (measured: 0.00 px of drift), the top comes DOWN first, the sides bulge, then it rebounds past rest and settles. No hover lift.
3. **Hover is the main trigger on a PC.** The mouse arriving plays a smaller wobble (60% of a press after his tuning, a little quicker); at most once per 350 ms; nothing on leave. Measured in Chrome: height -5.6% at 108 ms, +3.6% at 225 ms, -1.9%, +1.1%, -0.6%, still by ~610 ms, width swing 9.4%.
4. **A press or a tap plays the full wobble at once** (measured: -9.4% at 57 ms, +6.8% at 173 ms, -3.7%, +2.4%, -1.4%, +0.9%, still by ~810 ms), cancelled if the touch turns into a scroll; the haptic fires on the click, not on touch-down.
5. **Arrive (mobile scroll):** cards still below the fold rise from 28 px lower and transparent, then land with a squash and a settling wobble, once, staggered 70 ms. Measured: opaque by ~500 ms, landing wobble -6.0% / +3.8% / -2.2% / +1.4% / -0.8% until ~1.1 s. Cards already on screen when the page opens do not arrive. Without the script, with reduced motion or in the static tier everything is simply there.
6. **No ring** (the box that spread out like a wave and faded after a tap) and **no cursor circle.** The visual twin of a haptic is the wobble itself.
7. **Cards stay simple:** a big bold title top-left, one small muted line bottom-left, soft radius, no border, no number, no decoration (the owner's RasoiDesk screenshot: a peach card "1 / Restaurant live" and a white card "Same day / Setup to first bill").
8. **The numbers are the ones he tuned and approved (D-18):** amplitude 0.14, 4 wobbles a second, decay 4, 0.85 s, hover 60% of a press, arrive 28 px over 0.38 s (`src/site/motion/settings.ts`).
9. **The product's screens are not touched (D-19):** they keep the Material 3 design system; website work never edits `src/app/(app)`, `src/components` or `src/design-system`.

## How it is built (and why)
- **Two boxes per jelly (`Jelly.tsx`).** The slot never moves: it takes the pointer, so the mouse stays "on" the shape while the shape squashes (a shape that shrinks under the pointer flickers its own hover and drops edge clicks). The body inside wobbles. No padding tricks, no tilt layers.
- **All wobble on the individual `scale` / `translate` / `opacity` properties through the Web Animations API** (`wobble.ts`), one animation per element at a time (a new one cancels the old), baked from `spring.ts` keyframes (area-preserving, 8 keyframes per wobble). The file is `wobble.ts` because `jelly.ts` next to `Jelly.tsx` clashes on case-insensitive file systems (Windows, macOS): never name two files in a folder that differ only by case.

## Rules that came out of the review (still binding)
10. **The pointer target must not move** (see the slot above). A control that lifts, shrinks or tilts under the mouse drops edge clicks.
11. **A control that switches the motion tier must not animate on its own tap.** React runs the click handlers before the effect that writes `<html data-motion>`, so the feedback of that very tap sees the old tier. Give that control no feedback (the lab's "Halka mode" switch is plain), or write the tier synchronously in its own handler.
12. **A switch must not claim a state the system will not honour.** "Vibration on" while the static tier blocks every vibration is a lie: derive `enabled && !motionOff`, disable it, name the feature, not the state.
13. **The static tier still answers.** No motion is not no feedback: dim the control while it is pressed (`opacity: .7`); a plain press for small controls.
14. **Brand orange is a fill, not a text colour.** Ink on `#F7761A` is 5.74:1; orange text on cream is 2.7:1: large text needs `#de6a17` (3.3:1), normal text `#c24a00` (4.8:1). axe skips single-character text, so check display numerals by hand.
15. **A status message must expire with the state it describes** (derive `copiedJson === json`).
16. **Test patterns that can actually fail:** sample `getBoundingClientRect()` every frame to prove the bottom edge and the slot do not move; drive the cooldown with plain `page.mouse.move` calls (Playwright's `hover()` waits and can outlast a 350 ms cooldown); use a short viewport (500 px) so a card is below the fold on every project; `getByRole('status')` matches every `<output>`, so use a specific locator; skip mouse-only checks with `isMobile`.
17. **Haptics:** pulses under about 20 ms are imperceptible on several phones, so a `tick` is mostly its visual twin.
