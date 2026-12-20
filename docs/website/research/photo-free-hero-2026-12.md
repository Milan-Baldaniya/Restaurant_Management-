# Photo-free workflow hero — 2026-12-20

## Owner brief

The current hero was rejected. The replacement must be simple, modern and professional, and must not use the QR-code photo or the previous hero photography.

## Direction

- One promise: restaurant ke liye QR menu, order aur POS system.
- One product-specific visual: a live order-flow panel, not a generic dashboard or phone mockup.
- One motion style: a restrained enter transition; no scroll-jacking, parallax layers or auto-moving collage.
- One material language: paper, ink, rule lines and Restonu orange as the route marker.
- Mobile and desktop share the same composition so the hierarchy does not change at the breakpoint.

## Implementation evidence

`src/site/sections/ReferenceHero.tsx` contains only DOM text and the four workflow states. `referenceHero.module.css` contains no image, `next/image`, plate, background-image or parallax transform. The only visual animation is the reduced-motion-aware entrance transition.

## Acceptance

- No photo or QR-code image appears in the hero.
- The page has one clear H1 and one primary CTA.
- The panel explains the actual restaurant flow at a glance: Scan -> Order -> Kitchen -> Bill.
- At 375px the copy remains readable, the CTA remains reachable, and the workflow panel fits without horizontal overflow.
