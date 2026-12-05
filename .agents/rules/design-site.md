---
trigger: always_on
---

# The public website (`/`): its own design language, heavy motion allowed, quality first

**Every agent working on `/`, `src/site`, `src/app/(site)` or any marketing visual, film, 3D scene, Lottie, video or AI-media prompt for the site follows this file.** Start every session with `docs/website/RESUME-HERE.md`, then load the skill `restonu-site-craft` (`.agents/skills/restonu-site-craft/SKILL.md`, or `.claude/skills/...` for Claude Code). The plan of record is `docs/website/PLAN.md`; the owner's words are in `docs/website/00-owner-brief.md`.

## What the owner ruled (2026-12-05, verbatim sources in the brief)

| Ruling | Consequence here |
|---|---|
| The first design was rejected as AI slop; build from scratch, unique, more advanced than RasoiDesk, not a copy | Own design language: **not Material 3** (no `bg-surface`, `text-m3-*`, Ent/MUI on the site). Shared with the product only: the brand orange `#F7761A`, `src/lib/haptics.ts`, the copy infra |
| Heavy animation of all types, motion graphics, parallax, scrollytelling, Lottie, video, cartoons, 3D, haptics | The v1 restrictions are lifted for the site: parallax, ambient/looping motion, GSAP, ScrollTrigger, three.js (plain, r186), Lottie, canvas image sequences, video are allowed **when they serve the story or give feedback** |
| Quality and uniqueness first, performance later | Do not cut creative scope for budgets. Keep modules lazy and separable and keep the minimum fallbacks (no-JS content, reduced-motion path, static poster) from day one; tiers, budgets and optimisation are the later **Q pass** (`PLAN.md`) |
| Hinglish (Roman Hindi + English), FAQ too | `lang="hi-Latn"`; copy rules in `docs/website/references/rasoidesk.md` (voice) and the copy bible once written; banned: hype words ("seamless", "next level", "hassle-free", "ab X hoga smart"), em-dash confetti |
| No product links: no demo menu, demo kitchen, login | Nothing on the site links to `/r/*`, `/kitchen`, `/admin*`, `/platform*` (a Playwright test enforces it). Contact = WhatsApp + call-back form |
| Decisions are delegated; docs updated after every step | Decide, log in `docs/website/01-decisions.md` (decider, evidence, confidence, revisit trigger). **The unslop "show the Direction and wait" step becomes gate G1 with a 24-hour silence rule**; the hero build starts after "haan"/"tum karo" |

## Still binding

- **Content first:** the words and links are in the server HTML; one `<h1>`; real heading order; no content that stays invisible without JS (hidden start states only under a JS class and `prefers-reduced-motion: no-preference`; add a timeout reveal).
- **Reduced motion is a path, not a switch-off:** crossfades and opacity stay, pins/parallax/3D stop; a visible "motion/haptics band karo" toggle; no auto motion longer than 5 s without a pause.
- **Native scroll:** no wheel hijacking (NN/g: scrolljacking hurts more than it helps); scroll-scrubbed scenes are fine, scroll-jacked ones are not.
- **Hindi/Gujarati/Devanagari text is DOM text** (never canvas/WebGL text); Latin Hinglish may use SplitText.
- **Haptics only through `src/lib/haptics.ts`**, each with a visual twin; Android only.
- **Targets >= 44 px, focus visible, contrast AA**, `lang` marked on Hinglish spans; axe clean. **Brand orange `#F7761A` is a fill** (dark ink on it is 5.74:1); as text on cream it fails (2.7:1): large text needs `#de6a17`, normal text `#c24a00`.
- **Interaction feel:** follow `docs/website/design/interaction-lessons.md` (the shape sits on its bottom edge, a static slot keeps the hit area, a control that changes the motion tier has no feedback of its own, the static tier still answers a press, no ring and no cursor circle). **Jelly and the site's motion kit are for the marketing site at "/" ONLY (D-15), never for the admin, kitchen, guest menu or any product screen, and only on cards, the main CTA buttons and one hero object**; `tests/unit/site-isolation.test.mjs` enforces the import boundary.
- **No invented proof or claims:** no customer counts/logos/testimonials, sales uplift %, "0% commission", "GST compliant", online UPI, offline use, "AI-accurate" translation, savings in rupees, uptime, competitor comparisons, Zomato/Swiggy integration (`docs/website/research/v1-carryover.md`).
- **Evidence rule:** every claim in a reference/research doc carries evidence (frame# + ms, code excerpt, URL) or `UNVERIFIED`. Never describe a video from a thumbnail.

## Quality bar (checked at G1, G2 and Q2)

One big idea in one sentence and the swap test (put a competitor's logo on it: if it still works, fail); a signature (one visual device, one interaction, one motion style with 2 named easings); motion that has a director, not a library; real material (original 3D, AI stills with cleanup, licensed assets) and plausible product data; one risky signature scene with kill criteria and a poster fallback, everything else simple and perfect; craft details (loader that never delays the headline's first paint, press/hover/focus states, haptic map, scroll pacing, opt-in sound, designed static tier, WhatsApp link-preview card, skip-the-story link, persistent CTA, 404, favicon).

**10 slop tells (an audit agent checks them on screenshots + frame sheets after every visual step):** blue/purple gradient or glow orbs; Inter/Roboto/system font everywhere; three equal icon cards; a hero that fits any product (generic phone/laptop mockup); buzzword or English-SaaS stock copy; mangled or gibberish text in imagery; wrong hands/utensils or leather-plastic food; every section looks the same; everything floats/parallaxes at once; placeholder or stock-looking content. Plus the 5-second memory test with three people ("what do you remember, what is this product?").

## Do not

Change the product's screens (admin, kitchen, guest menu, company portal): they keep the Material 3 design system the owner finished (D-19), and website work stays in `src/site` and `src/app/(site)`. Copy RasoiDesk (its mascot, KOT/receipt/khata/corkboard, nav pill, fonts, palette) or v1 (phone-mockup hero, saffron panel); hand-draw organic art as SVG (clip-art look: code-art only for type, tickets, QR, UI, paths); build the whole site in one step; judge motion from one screenshot; commit third-party screenshots/frames/videos; let a placeholder (ugly grey box) survive to launch.

## AI media

Google AI Pro India keeps a visible watermark on AI images/video: frame shots crop-safe, never inpaint it away. Put a short "AI-generated / illustrative" credit line on the site. No fabricated testimonials or lookalike faces. Prompts: one byte-identical style preamble per film, text overlaid in HTML not generated, real/approved still as the first frame for video, details in `docs/website/research/ai-media-tools-2026-12.md`.

## Definition of done for every step

Code + tests -> typecheck/lint/build -> screenshots (+ frame sheets for motion) -> update `docs/website` (step card, `RESUME-HERE.md`, progress log, decisions; run `npm run docs:check`) -> secret scan -> commit + push (noindex WIP on live `/`) -> short Hinglish report to the owner saying what to check on the phone.
