# D4 amendments and the motion moments (reconciles D4, CR1, GL1; decided 2026-12-05, D-A20)

Three research and design pages were written in parallel and disagree in places (gap audit G38). **Rule: `design-system-site.md` (D4) wins tokens, type, palette and nav; the amendments below are the only changes.** Inputs: `../research/gap-audit-2026-12.md`, `../research/craft-details-motion-2026-12.md` (CR1), `../research/graphic-language-2026-12.md` (GL1, if present), `../research/texture-material-light-2026-12.md`.

| Topic | D4 said | CR1 / GL1 / audit said | Decision |
|---|---|---|---|
| The h1 | never animates | CSS-only masked word rise, first pixels within about 100 ms | **Amended:** a CSS-only word-mask rise (about 450 ms, once, `animation-fill-mode: both`, words stay in the server HTML, no JS gate, no hidden state), for the h1 and the h2s; off in Halka mode and under reduced motion. It must not delay the first paint of the h1. |
| Sound | none in v1 | opt-in "ting" | **No sound in v1** (a 7 KB success sound may return after G2). The "Awaaz chalu" microcopy stays unused. |
| Bars | 52/56 px, no blur | 56 px bar that blurs and hides on scroll | **D4 wins:** no blur, no hide-on-scroll. |
| Tiers | full and static | adds `lite` (Save-Data, deviceMemory <= 2: stills, no film frames) | **Amended:** a `lite` tier exists in the Q pass; until then the visible Halka offer (a quiet link) serves slow phones. |
| Libraries | library-free | assumes GSAP and SplitText | **Library-free in v1** (CSS, rAF, WAAPI). GSAP only if a later section needs it. |
| Status words in the stepper | numbered blocks, no words | the product's real status words in a cropped inset | **D4 wins for v1:** numbered blocks, each with a visually hidden label ("Step 1 of 5"); real product words as DOM fragments are a later improvement (gap audit improvement 2). |
| Pages | one page | `/` + `/privacy`; `/terms` only when there is a signup or a price | **`/` and `/privacy` at launch.** FAQ = a plain block after S6. JSON-LD = Organization + WebSite only. |
| Analytics | n/a | Vercel Web Analytics + Speed Insights, cookieless, no banner | **Adopted, owner to confirm.** No Google Analytics or Meta Pixel until a consent flow exists. |
| Indexing | noindex WIP | one env flag `SITE_LIVE` flips noindex, sitemap, robots and makes `/lab/*` answer 404 | **Adopted** (build at launch). |
| Lead alert | none | a Telegram message without the phone number | **Adopted, needs his bot token or an email.** |

## Motion moments by section (so a calm D4 is never read as "no animations")
The page is heavily animated where it matters and still on purpose elsewhere (one mover at a time, native scroll, no scroll-jacking).
| Section | What moves | How |
|---|---|---|
| S1 Hero | the h1 and the line rise word by word once; the glowing blank tent card pushes in 3-5% on load; the two CTA buttons wobble on hover and press | CSS; jelly press/hover |
| S2 Problems | the pile builds on the counter as each line arrives; Table 7's three calls pop as a visible 1-2-3 tally with a `tick`; the camera cuts to the owner's eyes (a 200 ms crossfade) | scroll-scrubbed stage (the spike) |
| S3 Solution | "Pehle yeh tha." (light) and "Ab yeh hai" (heavy); five Pehle -> Ab cards arrive with a landing wobble; the Free objects slide off; the saffron glow arrives and the tent card lands with the one hero wobble | jelly arrive on the five cards and the tent card; plain 200 ms slides for objects |
| S4 How it works | the order tracker fills Scan -> Bill with a `tick` per chapter; one object leaves per chapter (tray, slips, bell); the five-block status stepper lights; the fourth tick never comes | scroll-scrubbed; tracker by `animation-timeline: scroll()` with a fallback |
| S5 Plans | two columns arrive in place (opacity and 8 px, 200 ms); the blank card pushes 5% | CSS |
| S6 CTA | the phone rises; the two buttons wobble | plain slide; jelly |
| FAQ and footer | nothing but the native `<details>` open | none |
| Halka mode / reduced motion | all of the above becomes a designed static sequence (full counter, cleared counter, one frame per chapter with captions) | one switch |
