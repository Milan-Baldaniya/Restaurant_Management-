# Mobile parallax hero research — 2026-12-20

## Evidence read

- [D&AD: Apple AirPods Pro](https://www.dandad.org/work/d-ad-awards-archive/airpods-pro) describes a continuous scroll story passing through a fixed frame. **Decision:** use one pinned phone frame, not a sequence of unrelated hero cards.
- [MDN: Scroll-driven animation timelines](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations/Timelines) documents scroll and view progress timelines and notes that scroll-linked progress can avoid main-thread scroll listeners. **Decision:** use a named CSS view timeline with a static CSS fallback.
- [WebKit: A guide to Scroll-driven Animations with just CSS](https://webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/) breaks the mechanic into target, keyframes and timeline. **Decision:** each physical plate gets one clear transform/opacity job.
- [Figmatica: KFC depth scrolling case](https://figmatica.com/blog/kfc-depth-scrolling) frames restaurant depth scroll as a storyboard where each layer carries one idea. **Decision:** the scene reads as Table 7's order flow: counter → QR → ticket/phone.
- [Contra: Story Coffee & Friends](https://contra.com/p/bUgR2F6e-story-coffee-and-friends-scrollytelling-site-on-squarespace) reports removing extra floating cards after they crowded the menu. **Decision:** ticket, phone and bell start quiet and reveal only as the user scrolls; the QR tent owns the opening frame.

## Direction

**Ek scan. Poora counter.** Mobile is a small fixed camera looking at Table 7. A real counter plate is the back wall; the QR tent is the hero object; ticket, phone and bell enter along one route as scroll explains what Restonu connects. The desktop supplied banner stays unchanged.

## Implementation evidence

- `ReferenceHero.tsx`: server-rendered DOM copy plus real `a11`, `a13`, `a15`, `a16` and `a18` plates; no JS is required for the story to exist.
- `referenceHero.module.css`: `.mobileStory` owns `view-timeline-name: --table-seven`; only `transform` and `opacity` are scroll-driven; `.mobileSticky` is native `position: sticky` and the outer mobile hero uses `overflow: clip` so pinning works.
- Static fallback: without scroll-timeline support or with reduced motion, the counter and QR tent remain visible and all labels/CTA remain usable.
- Review captures: `.research-tmp/mobile-parallax-hero.png` and `.research-tmp/mobile-parallax-hero-scrolled.png` (ignored; not committed).

## Revisit trigger

If a real S24 shows jank or the secondary plates still read as decorative collage, demote the ticket/phone/bell to the static poster and keep only the counter + QR tent parallax. Do not replace the scene with a generic phone mockup.
