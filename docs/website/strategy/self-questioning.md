# D1: questions I put to myself, and the premortem (draft v1, 2026-12-05; revise after R4/R5 results)

The owner asked me to question myself until the plan is the best one. Answers carry a confidence (H/M/L); L means a test is named.

## A. Questions and current answers
1. **Who looks at this page, on what, arriving from where?** Restaurant owners and managers in India, mostly on Android phones (S24 and cheaper), arriving from a WhatsApp link or after a visit. So: phone-first, a WhatsApp link-preview card that already looks designed, and a poster that paints before any film loads (H).
2. **What must they believe after one minute?** Three things: guests order without installing an app; the kitchen sees the order at once; nothing is charged online and I can try it by talking on WhatsApp. Trust and simplicity before delight (H).
3. **What is the one idea?** "Ek order ka safar": one QR order from scan to bill, carried by ONE hero object that changes state across scroll sections (the loved grammar of pins A and C, taste rule 2). **Swap test: FAILS as a pure idea**, because any QR-menu product could claim that journey (H). The idea is only the spine. What makes it ours must be execution that competitors cannot copy by swapping a logo: the Indian restaurant world (steel tumbler, parchi, service bell, jaali light), the faceless-mannequin film language, one ownable device (a candidate: the parchi that turns into a screen ticket), the Hinglish voice, our own jelly micro-interactions. D3 must show the ownable device on frame 1 of every storyboard.
4. **What proof may we show without lying?** Product truths only: the real flow, "no online charge", "no app", Free vs Pro, honest limits ("delivery app nahi"). No counts, logos, percentages, testimonials (non-negotiable). The film may carry real product screens inside the scene; links to the product stay banned (D-02) (H).
5. **Where is the signature moment?** The first scene: phone meets the QR tent on Table 7 and the order leaves the table (G2 on the S24 and a low-end phone). Everything else is simpler and perfect (risk budget) (M).
6. **What does motion do for the product?** It explains the order flow in sequence (scroll = time) and it demonstrates the product's own promise: a tap that answers at once (spring feedback). Motion that does neither is cut (M).
7. **Who produces what?** The owner: stills and 8-s clips in Flow, WhatsApp/call numbers, Hinglish proofreading, a low-end phone. Me: everything else. His time is the bottleneck, so I batch asks and design for 12 clips or fewer (H).
8. **What if the film look fails the Flow calibration test (`../assets/flow-calibration-test.md`)?** Fallback ladder: (1) ink 2D plates + coded three.js objects; (2) AI stills with depth-parallax (still-to-film); (3) object-only story with CSS 3D (QR tent, phone, chit) + Lottie. Each rung keeps the spine (L: the test decides).
9. **What fails on a low-end Android?** Several decoders, canvas sequences, live WebGL. D-07 says quality first, so: poster-first hero, one decoder at a time, modules lazy and separable, reduced-motion path from day one, measure in Q (M).
10. **How do we avoid a rejection after the build?** Rejections happen at six storyboard frames (G1) and at the one-day phone spike, not after B1. Show two options visually, never only words (H).
11. **What do we already know the owner loves?** `taste-rules.md`: perceived craft (texture, focus, layout, grid), one object through sections, hold-move-hold, restraint (Apple, Savor, Masque), scroll-scrubbed clip frames (Lime Duo), and the RasoiDesk-style tap feel only (H).

## B. Premortem: "launch day, the owner says: this is AI slop again". Why? (ranked)
| # | Cause | Early signal | Counter-measure |
|---|---|---|---|
| 1 | AI tells in the film: morphing hands or plates, mangled text, plastic food, 24 fps judder | frame sheets show a limb or pattern changing between two frames | calibration test first; no generated text; no food close-ups; approved still as frame 0; 2-3 takes, keep the one that changes least; frame-sheet QA on every clip |
| 2 | Generic SaaS skeleton: hero + three cards + CTA over a video | storyboard sections could be reordered with no loss | sections come from the story beats, not from a template; 10-tell audit per step |
| 3 | Motion for its own sake: everything floats | more than one thing moves at once | one hero moves, the rest drifts; every moving thing passes the two-sentence test ("this shows ___; without it you would not know ___"); motion-language doc (D4) |
| 4 | Looks like RasoiDesk or any template | same palette, jelly on everything, mascot | do-not-redo list; own palette/type (D4); jelly only on press/hover feedback, never as decoration |
| 5 | Hinglish cringe or English-SaaS filler | words from the banned list; lines the owner would not say aloud | owner picks the copy (`../design/copy-spine.md`); proofreading before launch |
| 6 | Heavy and janky on a phone | first paint after 3 s; scroll jank on the low-end phone | poster-first, tiers decided before the heavy scene, Q pass with real throttled numbers |
| 7 | Generic type | Inter/Roboto look at 360 px | fonts chosen in D4 with real Hinglish lines at 360 px |
| 8 | Placeholders survive | grey boxes in the build | count must be 0 at the last B step |
| 9 | Accessibility fails (flashes, no pause, no reduced-motion path) | autoplay over 5 s without a pause control | design-site rules; Playwright reduced-motion test |
| 10 | Over-claiming | any number or "guaranteed" word | claims list in `copy-spine.md`; no invented proof |

## C. What we do not know yet (each has a test)
- Whether Flow/Nano Banana can hold the mannequin look at the quality of pins A/B/C: **Flow calibration test** (owner, 34 credits).
- How the page feels and performs on the S24 and a low-end phone: **one-day spike of the top two concepts** (D3).
- Whether the owner's Hinglish register matches my lines: **he picks 12 of 30** (copy spine).
- Whether the hover/click spring recipes feel right on touch: build the micro-interaction kit and test on the S24 (haptics through `src/lib/haptics.ts`).
- Whether a WhatsApp link card shows our poster: test with a real share before launch.

## D. Order of work that reduces risk first
copy spine pick (owner) -> Flow calibration (owner, in parallel) -> D3 six concepts + storyboards -> pick one + one stolen mechanic -> one-day phone spike of the top two -> G1 -> D4 design system and motion language -> D5 film script and hero asset prompts -> B0 foundations -> B1 hero (G2).
