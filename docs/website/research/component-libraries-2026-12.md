# UI motion and micro-interaction sources: ReactBits, 21st.dev, Aceternity UI, Jitter (evaluated 2026-12-05)

<!-- Source: research workflow R5, 2026-12-05. Every fact carries a source code [Sxx] (index in section 11, all read 2026-12-05) or is tagged (U) = unverified. (judgement) and (reasoning) = our own call, not a fetched fact. Nothing was installed, no third-party code was run (only our own small Node/Python helpers and curl for text files), no account was created, no personal data was typed anywhere. -->

<!-- Fact-check 2026-12-05: ten decision-critical claims (V1-V10) were re-opened at their primary sources; the result is the last section, "Verification (2026-12-05)". Statements fixed or extended in place carry a [V#] or [B#] tag that points there. -->

**Stack under test:** Next `^15.5.29`, React `^18`, Tailwind `~3.4.17`, TypeScript 5; gsap, motion, three, lenis, clsx and tailwind-merge are **not installed yet** (`package.json`, read 2026-12-05). Rules that bind this file: `.agents/rules/design-site.md` (native scroll, no wheel hijack; Latin Hinglish only for SplitText; reduced motion is a path; no auto motion over 5 s without a pause; no invented proof) and `docs/website/strategy/taste-rules.md` (premium restraint; the owner's love for jelly/bounce is about the *interaction*, not RasoiDesk's code).

## 1. Verdict (read this first)

| Source | What it really is for us | Code into our repo? | Licence verdict for a commercial marketing site | Do now |
|---|---|---|---|---|
| **ReactBits free** | Best-engineered parts bin of the four (223 component folders). Read it, hand-copy about 10. | **Yes**, with notices, inside the app | OK: MIT + Commons Clause, use "as part of an application, website, or product", never resell or republish the components [S01] | Copy `-TS-CSS` files by hand, no CLI |
| **Aceternity UI** (114 `registry:ui` items, free tier says "100+ components"; paid blocks/templates/interactions) | Small demo-quality snippets with a strong "template look" | **No** | One licence for free and Pro, forbids re-distributing "the Item ... or its source files" [S12]; our GitHub repo is **PUBLIC** (`gh repo view`, 2026-12-05) [S50] | Ideas only, reimplement |
| **21st.dev** | Marketplace; install needs an account API key; licence is per component (`MIT`, `mit`, `unknown`) | Only MIT items, taken from their open GitHub origin | ToS grants access "to view and use" content "solely through the official 21st.dev platform", states no licence to copy or modify (the author's own licence decides) and bans unauthorised redistribution [S20] [V7: wording corrected 2026-12-05, was "gives no copy licence of its own"] | Skip the site; read Fancy Components and Motion Primitives on GitHub (both MIT) |
| **Jitter UI-elements** | Motion-design editor with a template gallery, not code | n/a (exports are media) | Templates "free to remix ... even commercially", no attribution [S27]; free-plan exports carry a Jitter watermark [S26] | Not a component source |

Ten decisions that fall out of this (all reversible, owner can overrule):

1. **Our own jelly/bounce system, generated from physics** (CSS `linear()` spring tokens + individual `scale/translate/rotate`), not copied from RasoiDesk, ReactBits or Aceternity. Section 5.
2. **One animation engine: GSAP** (already planned; free incl. SplitText, Draggable, Inertia [S34]) plus CSS. No Motion unless a component is too costly to rewrite (Motion is about 33 KB gz [S38]; GSAP core 28.4 KB gz [S35]; both together about 61 KB gz).
3. **No three.js for UI decoration.** Three is about 179 KB gz in full builds [S37]; R3F 9 needs React 19 (decision D-A03). 3D carousels use CSS 3D.
4. **Hand-copy, never `npx shadcn add`** for ReactBits: the registry lists `react-dom@^19.0.0` for 3 components and `@hugeicons/*` for 14 of the 95 we scanned [S06] [V3: both counts are for the 95-set; the whole registry of 223 lists `react-dom@^19.0.0` for 5 components and `@hugeicons/*` for 28].
5. **Use the `-CSS` variants** (plain CSS files, no Tailwind coupling). The `-TW` variants are mostly v3.4-safe (4 exceptions) but Pro's Tailwind variant targets v4 [S06, S09].
6. **Aceternity and 21st.dev source never enters git.** Reimplement the idea (about 30 lines each). Public repo plus "no re-distribution of source files" is the conflict [S12].
7. **Shortlist: 25 components** (section 4); only 3 are worth copying nearly as-is (ScrollExpand, Magnet, TiltedCard), 5 are carousels/galleries to test on a real phone (#20-#24), the rest are references to reimplement.
8. **Avoid list is long on purpose** (section 6): ReactBits alone ships 68 backgrounds (aurora, particles, shader glow) among its 223 folders [S05], and Aceternity's free list is full of beams, meteors and sparkles [S16]: exactly the "AI slop" look the owner rejected.
9. **Jitter** is useful only as a place where the owner can author a Lottie or loop himself; its templates are fintech/iOS/AI-prompt UI mockups and cannot carry hover/press physics (section 7).
10. **Accessibility is where these libraries are weakest**: Aceternity free items have **0 of 39** reduced-motion checks [S15]; ReactBits has 88 of 95 [S06]. We add the gates ourselves (section 8).

### Side-by-side

| | ReactBits free | Aceternity UI | 21st.dev | Jitter UI-elements |
|---|---|---|---|---|
| Size | 223 folders in `src/content` (README says 215+) [S02, S05]; 53,496 stars, last push 2026-12-03 [S04] | `registry.json`: 114 `registry:ui`, 19 `registry:component` ("interactions"), 189 `registry:block` [S14] | e.g. 187 cursor-tagged, 122 spring-tagged components [S23] | 65 template links in the page HTML [S25] |
| Delivery | shadcn CLI `@react-bits/<Name>-<TS or JS>-<TW or CSS>`, jsrepo, or copy; public `public/r/*.json` registry [S02, S06] | shadcn CLI `@aceternity/<slug>`; `registry/<slug>.json` public for free items (HTTP 200); all 19 Pro "interactions": HTTP 401 [S15, S17; B1] | `npx shadcn@latest add "https://21st.dev/r/<author>/<slug>?api_key=$API_KEY_21ST"`, copy prompt, MCP, REST [S22, S23] | "Remix for free" button (needs login), then export from the Jitter editor [S30] |
| Licence | MIT + Commons Clause, (c) 2026 David Haz [S01] | "Aceternity Licence" [S12] | per component field + ToS [S20, S23] | help-center article [S27] |
| Paid tier | Pro: $129 / $249 / $349 one-time [S09] | $169 (1-yr, regular $249), $199 lifetime (regular $299), $1,590 team (regular $1,990) [S13] | Builder $6/mo yearly or $8/mo quarterly; free = 2 copies/day [S21, S22] | Pro/Max/Ultra, prices not captured (U) [S26] |
| Engines pulled | gsap (14 of 95), motion (15), three (3), ogl (1), none (47) [S06] | `motion` (34 of 39 import `motion/react`), sometimes `@tabler/icons-react` [S15] | per item (U) | Lottie player or video |
| React 18 | Yes; 1 of 95 is React-19-bound (ModelViewer) [S06] | Yes (`motion/react`) [S15] | (U) per item | n/a |
| Tailwind 3.4 | CSS variants: not applicable; TW variants: 4 of 95 use v4 trailing `!` [S06] | Mostly yes; `magnetic-button` uses v4-only `var(--color-blue-500)`; Pro templates are Tailwind v4 [S15, S18] | (U) | n/a |
| Reduced motion | 88 of 95 handle it [S06] | 0 of 39 [S15] | (U) | n/a |

## 2. The four sources in detail

### 2.1 ReactBits (free library) and ReactBits Pro

| Question | Finding |
|---|---|
| What it is | "Animated React components for websites people remember", five categories: Text Animations 33, Animations 38, Components 48, Micro 34, Backgrounds 63 (README); repo tree on 2026-12-05 lists 39 / 68 / 48 / 35 / 33 folders (Animations / Backgrounds / Components / Micro / TextAnimations, alphabetical order; re-counted, total 223) [S02, S05] [B2]. 53,496 stars, 2,725 forks, 2 open issues, last push 2026-12-03 [S04]. Moves fast (new Heatwave component on 2026-12-02): pin by copying files, not by CLI version. Also five browser tools (Background Studio, Center Stage, Shape Magic, Texture Lab, Sound Lab) which we do not need [S02]. |
| Delivery | `npx shadcn@latest add @react-bits/SplitText-TS-TW`, or `npx jsrepo@latest add https://reactbits.dev/r/SplitText-TS-TW`, or copy from the Code tab; suffix = JS/TS then CSS/TW [S02, S08]. Each variant is a public JSON (`public/r/<Name>-<LANG>-<STYLE>.json`) holding `dependencies[]` and the full file text [S06]; the same files live in `src/ts-default` (TS+CSS), `src/ts-tailwind`, `src/content` (JS+CSS), `src/tailwind` [S05]. Component pages on reactbits.dev are client-rendered (the fetch returned only static text) so we read the registry JSON instead [S11]. |
| **Licence in force** | `LICENSE.md` titled "MIT + Commons Clause License Condition v1.0", (c) 2026 David Haz. Grants use, copy, modify, merge, publish, distribute "as part of an application, website, or product"; commercial use allowed "so long as you do not sell, sublicense, or redistribute the components themselves" (alone, in a bundle, or as a ported version); the copyright and permission notice must be in "all copies or substantial portions". Same limit for their tools and sounds; exports may be used commercially but not resold as packs [S01]. GitHub shows it as "Other / NOASSERTION" (custom) [S04]. README says some code "draws inspiration from publicly available code examples" (credit on request), so per-component provenance is (U) [S02]. |
| Pro-only parts | Separate licence-keyed registry (`@reactbits-pro/...`): Starter $129 (255 animated components), Pro $249 (+400 page blocks, 300 app UI blocks, Agent Kit), Ultimate $349 (+18 templates); annual $99 / $149 / $199 [S09]. Licence (agreement v2.2, effective 2026-09-11; read in full, V2): one developer (sec. 2.1), unlimited client and own projects (2.2); forbids making the Product or a substantial part of it available "including as part of open source repositories" (2.4) and building template packs, UI kits or component libraries from it (2.4); bans AI training and published datasets only for models whose outputs are "made available to others", coding agents are expressly allowed (2.5); all sales final, and a refund ends the licence and requires deleting every copy, repo copies included (6.2, 6.4) [S10]. "Built for React 19 + Next.js 16 (works back to React 18)", Tailwind 4 or vanilla CSS [S09] (vendor claim, U). We cannot read Pro source before paying: **not recommended now**. |
| Dependencies actually pulled (95 components scanned by script, about 25 of them read closely; our candidate set, not a random sample) | none: 47; `motion@^12.23.12`: 15; `gsap@^3.13.0`: 14 (+`@gsap/react@^2.1.2` for SplitText); `@hugeicons/*`: 14 (icons used only for demo content, e.g. CardSwap, Carousel, MagicBento, Stepper); `three@^0.180.0`: 3 (BlobCursor, Lanyard, ModelViewer); `react-dom@^19.0.0`: 3 (Dock, Masonry, TargetCursor: they only call `createPortal`, which React 18 has); `@use-gesture/react`: 1; `ogl`: 1 (FlexCarousel); R3F + drei: 1 [S06]. [V3: the same scan over all 223 files gives none 135, motion 28, gsap 18, hugeicons 28, ogl 10, three 6, `react-dom@^19.0.0` 5 (Dock, Masonry, Shredder, TargetCursor, WarmTooltip), matter-js 2, vgpu 2, @use-gesture/react 1, R3F + drei 1.] The ReactBits website itself runs React ^19 and Tailwind ^4 [S07]. |
| Typical bundle cost | Own code of the shortlisted components: 2.8 KB gz (Magnet) to 12.6 KB gz (CircularGallery), measured as gzip -9 of unminified TSX+CSS, so the shipped min+gz is lower [S06, measured]. Engines on top: section 3. |
| Works on React 18 + Tailwind 3.4 + Next 15 App Router? | **Yes, with care.** Scan of the 95 sources found no `use()`, `useActionState`, `useEffectEvent`, `<ViewTransition>` or Context-as-provider; only `ModelViewer` takes `ref` as a prop and needs R3F 9 (React 19) [S06]. Every shortlisted file starts with `'use client'` [S06]. Next 15.5.29 lists React ^18.2.0 or ^19.0.0 as its peer range [S39]; `motion` 12.23.12 lists React ^18.0.0 or ^19.0.0 [S39]. TW variants: only FlipCard, FoldText, Folder, SlingButton use v4 trailing `!` (v3.4 wants a leading `!`) [S06, regex scan] [V3: true for the 95-set; across all 223 TW files 11 use it (also BellToggle, CallChip, CodeSlots, FolderFloat, RefineFrame, StatusMark, SwipeRow). The "no React-19-only API" result holds for all 223 sources]. |
| Quality signals | 88 of 95 handle `prefers-reduced-motion` (missing: BubbleMenu, DomeGallery, GlassSurface, GradualBlur, PixelTrail, Ribbons, StaggeredMenu); carousels carry roles, `aria-live`, arrow keys, roving tabindex; Magnet/TargetCursor/TiltedCard gate touch; CircularGallery and CardSwap pause offscreen via IntersectionObserver and `visibilitychange` [S06]. Defaults to override: CardSwap `autoplay = true`, CircularCarousel `autoplay = 'drift'`, ScrollStack wheel `preventDefault` [S06]. |

### 2.2 21st.dev

| Question | Finding |
|---|---|
| What it is | Community catalog where design engineers publish React + Tailwind components, templates, shadcn themes, shaders and gradients; it presents itself as a registry rather than a component library (fetch summary) [S19]. Hosts whole libraries as sub-collections (Magic UI, Motion Primitives, Fancy Components, Spell, beUI, Cnippet appear in `Library:` fields) [S23]. |
| Delivery | `npx shadcn@latest add "https://21st.dev/r/<author>/<slug>?api_key=$API_KEY_21ST"`; the key is generated at https://21st.dev/mcp, i.e. **needs an account** [S23, S24]. Also "copy prompt" for AI tools, MCP server (`https://21st.dev/api/mcp`), REST + OpenAPI, markdown twin of supported pages (`.md` suffix or `Accept: text/markdown`) [S19, S22]. Free plan: "2 component code retrievals, copies, or installs per day" across web, MCP and CLI [S22]; Builder $6/mo billed yearly ($8/mo quarterly) for unlimited [S21]. Component pages we fetched do not state whether the code is visible without login (U) [S24]. |
| **Licence in force** | There is **no blanket licence**. Each `.md` page has a `License:` field: `MIT` (kevingirelli/magnetic, danielpetho/stacking-cards), `mit` (ibelick/tilt, ibelick/cursor, kedhareswer/dish-orbit-carousel), **`unknown`** (Magic UI smooth-cursor, beUI Bouncy Accordion) [S23]. ToS (last updated July 20, 2026; read in full on 2026-12-05, wording verified, V7): marketplace content is the "sole and exclusive property of their respective authors and 21st Labs Inc."; users get access "solely through the official 21st.dev platform"; open-source-based items must keep their licence and credit the author; redistributing, selling or licensing content "without authorization" is banned; previews and media are 21st-owned; copies on other sites must link back; AI training banned [S20]. Net: rely on the author's MIT line only for items whose open origin we can read on GitHub; treat `unknown` as unusable. |
| Dependencies | Per item: Stacking Cards = `motion`; Food Menu Scroll Carousel = `gsap` + ScrollTrigger [S24]. Tailwind and React versions are not shown on the pages we read; (U). |
| Bundle cost | Per item; the on-topic ones are tiny. Not measurable without the source (U). |
| Works on our stack? | (U) per item. We cannot read code without an API key, and we may not create accounts in this task. Items from open libraries (Motion Primitives, Fancy) are readable on GitHub [S32, S33]. |
| Restaurant-relevant finds (code unreadable, so (U)) | "Food Menu Scroll Carousel" by kedhareswer (MIT, GSAP ScrollTrigger, "page scroll swings each plate out on an orbit") https://21st.dev/@kedhareswer/components/dish-orbit-carousel ; "3D Curved Carousel" (WebGL, MIT) https://21st.dev/@kedhareswer/components/3d-curved-carousel [S23, S24]. |

### 2.3 Aceternity UI

| Question | Finding |
|---|---|
| What it is | Animated components, blocks, full pages, interactions and templates "for React, Next.js, Tailwind CSS and Motion" [S12 footer]. Free tier "100+ free components"; paid: 200+ blocks, 15+ templates (components page says 17), 5 pages, 19 interactions [S13, S16]. |
| Delivery | `npx shadcn@latest add @aceternity/wobble-card` (plus a manual `noise.webp` download for that item) [S17]. Public registry JSON: `https://ui.aceternity.com/registry/<slug>.json` returns code for free items; all 19 Pro "interactions" return HTTP 401 [S15] (re-probed 2026-12-05, B1: the earlier 11 were a subset; of the 189 `registry:block` items 182 return 401 and 7 demo blocks are public). |
| **Licence in force** | "Aceternity Licence", read in full [S12]: permits unlimited end products "for yourself or your clients", distribution of end products, modification and combination, multi-use. **Prohibits** re-distributing "the Item as a stock image or its source files, regardless of modifications", selling or distributing the Item or derivatives on any marketplace, and making themes/templates/derivative products to sell. No attribution clause. The page says "each item available for purchase or download" and makes **no free/Pro distinction**, so the free items are under the same terms. Our repo is public (checked 2026-12-05): committing their source is a redistribution risk (judgement; ask the vendor if the owner insists). Pro: $169 for 1 year (regular $249), $199 lifetime (regular $299), Team $1,590 (regular $1,990), all one-time [S13]. |
| Dependencies | `motion` imported from `motion/react` in 34 of the 39 free items we read; `@tabler/icons-react` in apple-cards-carousel, floating-dock, compare, carousel; every item expects a `cn()` helper (clsx + tailwind-merge) [S15]. **tailwind-merge v3 drops Tailwind v3 support** [S40] and npm latest is 3.7.3 [S39]: on Tailwind 3.4 pin v2.x (2.6.2, the npm `tailwind-merge-2` tag, V10) or write `cn` with clsx only. |
| Tailwind | Mostly plain utilities; `magnetic-button` uses `var(--color-blue-500)` (a v4 theme variable; B1: 7 of the 114 free items use `var(--color-*)`: magnetic-button, 3d-marquee, loader, image-generation-loader, background-ripple-effect, noise-background, scales) and their Pro templates are "Next.js 15, Tailwind CSS v4 and Motion" [S15, S18]. |
| Bundle cost | 0.8 to 2.7 KB gz(src) per item for the ones we measured (magnetic-button 0.8, direction-aware-hover 1.2, lens 1.1, floating-dock 1.6, apple-cards-carousel 2.7), plus Motion about 33 KB gz [S15, S38, measured]. |
| Works on our stack? | React 18: yes. Next App Router: items start with `"use client"` (except `following-pointer`). Quality: **0 of 39 (the sample we read; B1: a regex scan of all 114 free `registry:ui` items finds 5 with reduced-motion handling: tracing-beam, image-generation-loader, cloud-shader, chromatic-image, background-cubes-grid) handle reduced motion; 15 of 39 attach mouse handlers (not pointer events, no touch gate); `direction-aware-hover` and `glare-card` leave `console.log` in the code; `magnetic-button` calls `setState` on every mousemove** [S15]. These are demos, not production primitives. |

### 2.4 Jitter UI-element templates (short; full answer in section 7)

Jitter (jitter.video) is a browser motion-design editor ("collaborative motion design tool" [S31]). The UI-elements gallery lists about 65 templates (Animated Search Bar, Counter: Progress Ring, Liquid Glass Toggle, Button: Hover Effect, The Vault payment cards, The Prompt AI chat, iOS notifications) [S25]. A template page has price "Free", a duration, a ratio and one button, "Remix for free", which goes to a login page [S30]. Licence per the help center: templates are "free to remix, transform, and build upon for any purpose, even commercially", "No attribution is required", outside creators' templates may carry their own terms [S27]. Free plan exports Video, GIF and Lottie at 720p/30fps (and is capped at 3 workspace files with limited AI credits, V8) and the Jitter watermark is removed only from Pro up [S26].

### 2.5 Two MIT libraries met on the way, and one out-of-scope tool

- **Fancy Components** (github.com/danielpetho/fancy): MIT, (c) 2024 Daniel Petho; 49 component files (text, blocks, carousel, physics, image); the five we opened import `motion/react` and `cn` [S32]. Some are by contributors (stacking-cards header: "author: Khoa Phan") [S32]. Readable on GitHub without any account.
- **Motion Primitives** (github.com/ibelick/motion-primitives): MIT per GitHub's licence API (file `LICENCE.md`) [S33]. Its `Cursor` (3.3 KB of source) and `Tilt` (1.9 KB) have no touch or reduced-motion gate [S33].
- **April Zhu "Picture This"** (owner named it): a skill for Claude Code/Codex/Gemini CLI that returns an app screen with hand-inked illustrations; Mac + Chrome only; free for personal use only, commercial work needs a paid plan; the page showed a direct download, no email form [S49]. Not a motion source. We entered no email or name anywhere.

## 3. Engine weights (measured 2026-12-05)

| Library | min | gzip -9 | How |
|---|---|---|---|
| gsap 3.15.1 core | 73,357 B | 28,448 B | jsDelivr `dist/gsap.min.js` [S35] |
| ScrollTrigger | 44,683 B | 17,991 B | same [S35] |
| SplitText | 7,955 B | 3,640 B | same [S35] |
| Draggable / InertiaPlugin | 35,762 B / 7,335 B | 13,487 B / 3,239 B | same [S35] |
| Flip / Observer | 25,596 B / 10,055 B | 9,707 B / 4,312 B | same [S35] |
| CustomEase / CustomBounce | 7,143 B / 2,068 B | 3,655 B / 1,116 B | same [S35] |
| three 0.180.0 (module + core, full builds) | 338,908 + 381,124 B | 78,794 + 100,467 = 179,261 B | jsDelivr `build/` [S37]; tree-shaking trims it |
| lottie-web 5.13.0 (light / full) | 168,394 / 305,704 B | 46,460 / 76,122 B | jsDelivr `build/player/` [S41] |
| Motion (`motion` component / `m` + `domAnimation` / `useAnimate` mini) | n/a | about 33 KB / about 5 + 24 KB / 3.3 KB | vendor docs, not measured by us [S38] |

GSAP licence: the npm README says "100% FREE including ALL of the bonus plugins ... even for commercial use" and `package.json` points to the standard "no charge" licence [S34]; gsap.com/standard-license answered with a bot check ("One moment, please...") so the primary page is **unread** [S51] (re-tried 2026-12-05, same check, V9). The licence text itself (effective 2025-04-30) was read in two identical secondary copies: "Permitted Uses" are any website, web application or digital interface, "Prohibited Uses" only tools that let users build visual animations without code and compete with Webflow (V9). Re-read the primary page by hand before launch.

## 4. Shortlist: 25 components

Evidence for every ReactBits row: the exact code the CLI installs, `https://raw.githubusercontent.com/DavidHDev/react-bits/main/public/r/<Name>-TS-CSS.json`, same as repo folder `src/ts-default/<Category>/<Name>/`, read 2026-12-05 [S06]. Page links are for looking at the demo. "gz(src)" = gzip -9 of the unminified source, an upper bound. **Fit** is our judgement against `strategy/taste-rules.md`. **Adopt**: COPY (file into `src/site/ui/vendor/<lib>/` with notice), REIMPLEMENT (own code, idea only), REFERENCE (read, do not ship).

### 4.1 Cursor and pointer

| # | Component, source | What it does (read in source) | Deps and licence | Mobile / low-end cost | Fit and why | Adopt |
|---|---|---|---|---|---|---|
| 1 | **Magnet**, ReactBits [page](https://www.reactbits.dev/animations/magnet) | Child leans toward the pointer inside a `padding` radius with its own spring (stiffness 170, damping 16, mass 1, zeta 0.61), optional tilt/scale; one shared window `pointermove`; only the nearest magnet is active | none; MIT + CC [S01, S06] | rAF only while moving, sleeps at rest; ignores `pointerType === 'touch'`; reduced motion = no pull; 2.8 KB gz(src) | **4**. "Button leans to your hand" is the tactile cursor feel the owner likes, tiny and safe. Use on 1-2 primary CTAs only (magnetic buttons are common) | COPY single file; set spring to our `lift` numbers; add `(hover: hover)` gate |
| 2 | **Cursor (label follower)**, Motion Primitives [source](https://github.com/ibelick/motion-primitives/blob/main/components/core/cursor.tsx), also [21st.dev](https://21st.dev/@ibelick/components/cursor) | Custom cursor node following the pointer through Motion springs, any children as label ("Dekho", "Scan karo"), optional attach to a parent | `motion`, `cn`; MIT [S33, S23] | `mousemove` on document; sets `document.body.style.cursor = 'none'`; no touch/reduced-motion check; its parent `mouseenter` cleanup passes a new function so it never detaches [S33] | **4 as concept** (label over the film = Savor/Masque restraint), **2 as code** | REIMPLEMENT: GSAP `quickTo` (API from memory, U) + one node; fine pointers only; never hide the system cursor page-wide |
| 3 | **ImageTrail**, ReactBits [page](https://www.reactbits.dev/animations/image-trail) | Images spawn along the pointer path, GSAP timelines (`power4`, drift/brightness variants); `mousemove` + passive `touchmove` on a container | `gsap`; MIT + CC [S06] | 2.7 KB gz(src); one `<img>` per trail item; disable on coarse pointers (U whether it fights scroll on touch) | **3**. Dish stills trailing the cursor in a "menu" band is cinematic if photos are real and consistent, but it is a known agency effect | COPY + gate; only when we own 8-12 strong dish stills |

### 4.2 Elastic, jelly, bounce (references for our own system)

| # | Component, source | What it does | Deps and licence | Cost | Fit and why | Adopt |
|---|---|---|---|---|---|---|
| 4 | **JellyRadio**, ReactBits [page](https://www.reactbits.dev/micro/jelly-radio) | Radiogroup chips: chosen chip swells (`swell 0.2`), neighbours are pushed out (`barge 6 px`) and shrink 5 percent; x, scaleX, scaleY each get their own spring (`stiffness 580`, `bounce 0.25`, so zeta 0.75); roving tabindex, arrows, Home, End | `motion`; MIT + CC [S06] | 3.6 KB gz(src) + Motion; `ResizeObserver` + `document.fonts.ready` remeasure; reduced motion jumps | **4**. Best "jelly" reference of the four sources: squash differs per axis and neighbours react | REFERENCE; rebuild with our `tap`/`jelly` tokens in CSS, keep the keyboard model |
| 5 | **SquishSwitch**, ReactBits [page](https://www.reactbits.dev/micro/squish-switch) | Switch whose thumb stretches with velocity (`FLOW_SPRING` 320/40/0.6, `SWELL_SPRING` 520/34/0.6, move spring 170/21.5/0.9); drag or tap; `role="switch"`; Escape cancels | `motion`; MIT + CC [S06] | 2.9 KB gz(src) + Motion | **3**. We may have no toggle; the stretch-by-velocity idea is the gold | REFERENCE (idea: stretch = f(velocity)) |
| 6 | **Stack**, ReactBits [page](https://www.reactbits.dev/components/stack) | Pile of cards to drag, flick or click through; thrown card tucks underneath; arrow key, `role="group"`, fallback | `motion`; MIT + CC [S06] | 6.7 KB gz(src) + Motion; rAF + pointer events | **4**. A tactile pile of order chits or dish cards | REIMPLEMENT with GSAP Draggable + Inertia (+16.7 KB gz [S35]); COPY only if Motion is approved for 3+ components |

### 4.3 Tilt, shine, reveal-on-hover

| # | Component, source | What it does | Deps and licence | Cost | Fit and why | Adopt |
|---|---|---|---|---|---|---|
| 7 | **TiltedCard**, ReactBits [page](https://www.reactbits.dev/components/tilted-card) | 3D tilt toward pointer with glare, soft shadow, floating layers, flip side; own spring stepper; checks `(hover: none) and (pointer: coarse)`; touch press lifts; IntersectionObserver | none; MIT + CC [S06] | 6.8 KB gz(src); rAF while busy | **4**. Plate/menu card that feels like an object; premium only if shadow and glare are tuned to our palette | COPY TS-CSS, strip demo content, lower glare opacity, use on 2-3 cards only |
| 8 | **GlareHover**, ReactBits [page](https://www.reactbits.dev/animations/glare-hover) | Light streak sweeps across any element following pointer direction; pauses offscreen and when the tab is hidden | none; MIT + CC [S06] | 3.6 KB gz(src) | **3**. Sheen suits glossy things (steel, glass, enamel); on flat paper it reads as glow slop | COPY, rare use |
| 9 | **Direction Aware Hover**, Aceternity [page](https://ui.aceternity.com/components/direction-aware-hover) | Image card whose caption/overlay slides in from the edge the pointer entered (atan2 on enter) | `motion`; Aceternity Licence [S12, S15] | 1.2 KB gz(src); `onMouseEnter` only (no touch, no keyboard path), no reduced motion, leaves `console.log` [S15] | **4 as idea**: dish card reveals name and price from the side you came from; native to menus | REIMPLEMENT (about 30 lines: pointer events, CSS `translate`, `:focus-visible` parity). Source stays out of git |
| 10 | **Lens**, Aceternity [page](https://ui.aceternity.com/components/lens) | Circular magnifier over any child via radial-gradient mask + scaled copy | `motion`; Aceternity Licence [S12, S15] | 1.1 KB gz(src); React `setState` on every `mousemove` and a mask repaint = jank on low-end; mouse only [S15] | **3**. "Texture, focus view" taste: inspect cheese, crust, clay detail; desktop toy | REIMPLEMENT with CSS variables written from rAF and `clip-path`, no React state |

### 4.4 Text

| # | Component, source | What it does | Deps and licence | Cost | Fit and why | Adopt |
|---|---|---|---|---|---|---|
| 11 | **SplitText**, GSAP plugin; ReactBits wrapper [page](https://www.reactbits.dev/text-animations/split-text) | Staggered line/word/char reveals. GSAP's own SplitText splits by grapheme (`Intl.Segmenter`), sets `aria-label` on the parent and `aria-hidden` on pieces by default (`aria: "auto"`), `autoSplit` re-splits after fonts load [S36] | `gsap`, `@gsap/react` (wrapper); GSAP free per README; licence text read only in secondary copies [S34, S51, V9] | SplitText +3.6 KB gz on top of GSAP core 28.4 KB [S35] | **4**. Hinglish serif headline reveals; **Latin script only** (site rule), never split Devanagari/Gujarati | Use GSAP SplitText directly inside our own `<Reveal>`; skip the ReactBits file |
| 12 | **Counter**, ReactBits [page](https://www.reactbits.dev/components/counter) | Odometer, digits roll to each value; `Intl.NumberFormat` via `locale` and `format` props (default `en-US`); a screen-reader span carries the full value while the animated digits are `aria-hidden` [S06] | none; MIT + CC | 6.1 KB gz(src); IntersectionObserver; reduced motion handled | **4**. Bill total / order number rolling in the "Bill" chapter; tactile | COPY; `locale='en-IN'` (lakh grouping) |
| 13 | **ScrollVelocity**, ReactBits [page](https://www.reactbits.dev/text-animations/scroll-velocity) | Text marquee whose speed and distortion follow scroll velocity; `pauseOnHover` | `motion`; MIT + CC [S06] | 3.6 KB gz(src) + Motion | **3**. One restrained big-serif marquee (Lime Duo's "big serif marquee" is a loved reference, `references/INDEX.md`); never loud poster type (Hungry Tiger is hated) | REIMPLEMENT: GSAP ticker + ScrollTrigger velocity (U), no Motion |
| 14 | **BlurText**, ReactBits [page](https://www.reactbits.dev/text-animations/blur-text) | Words/letters resolve from blur; wrapped in `MotionConfig reducedMotion="user"` | `motion`; MIT + CC [S06] | 4.4 KB gz(src); `filter: blur` on large type costs on low-end | **4 as concept**: rack-focus text matches the shallow-focus taste | REIMPLEMENT in GSAP/CSS (about 15 lines), one heading per section |
| 15 | **FoldText**, ReactBits [page](https://www.reactbits.dev/text-animations/fold-text) | Lines/words/chars unfold like creased paper (`foldStyle` paper, blinds, flip; `creaseShading`; triggers mount, hover, scroll, loop) | `gsap` + ScrollTrigger; MIT + CC; the TW variant has v4 `!` [S06] | 4.7 KB gz(src); reduced motion handled | **3**. Paper metaphor fits menu and chit; per-letter 3D fold can turn gimmicky, test on one headline | COPY (CSS variant) or drop |

### 4.5 Scroll stacks, section transitions, galleries

| # | Component, source | What it does | Deps and licence | Cost | Fit and why | Adopt |
|---|---|---|---|---|---|---|
| 16 | **Stacking Cards**, Fancy Components [source](https://github.com/danielpetho/fancy/blob/main/src/fancy/components/blocks/stacking-cards.tsx), [21st.dev](https://21st.dev/@danielpetho/components/stacking-cards) | Sticky cards scale down as later cards stack over them (`useScroll`, `useTransform`); 2.3 KB of source | `motion`, `cn`; MIT [S32, S23] | 0.9 KB gz(src); transforms only | **4**. QR, menu, chit, plate, bill as stacking chapters; no scroll hijack | REIMPLEMENT with CSS `position: sticky` + ScrollTrigger scrub; or COPY with attribution (credit Khoa Phan) if Motion is approved |
| 17 | **ScrollStack**, ReactBits [page](https://www.reactbits.dev/components/scroll-stack) | Cards pin and stack, dim/blur/tilt options; own glide with a non-passive `wheel` listener that calls `preventDefault`, inside its own `overflow-y: auto` scroller unless `useWindowScroll` | none; MIT + CC [S06] | 4.0 KB gz(src); reduced motion handled | **3 as shipped** (breaks "no wheel hijack"), **4** with `useWindowScroll` and `smoothScroll={false}` | COPY with those two props, or REIMPLEMENT as #16 |
| 18 | **ScrollExpand**, ReactBits [page](https://www.reactbits.dev/animations/scroll-expand) | Rounded media frame grows to full bleed as you scroll (`scrollDistance`, `holdDistance`, `scrollHint`); passive scroll listener; `useWindowScroll` prop | none; MIT + CC [S06] | 2.9 KB gz(src); reduced motion handled | **5**. "Inset card expands to full-bleed" is in our loved Lime Duo notes (`references/INDEX.md`) and is Apple/Savor-grade restraint: one clean transition into the hero film | COPY TS-CSS, swap in poster/video, test on a real phone |
| 19 | **GradualBlur**, ReactBits [page](https://www.reactbits.dev/animations/gradual-blur) | Progressive edge blur from stacked masked `backdrop-filter: blur()` layers (default 8, max 16) | none; MIT + CC [S06] | 3.2 KB gz(src); **8 backdrop layers are GPU-heavy on low-end Android**; no reduced-motion code (static effect) | **4**. Apple-like soft edge under a sticky nav or over film captions | COPY with `layers=3`, static gradient fallback on weak devices |
| 20 | **AccordionGallery**, ReactBits [page](https://www.reactbits.dev/components/accordion-gallery) | Panels expand on hover or focus with parallax imagery and captions; GSAP timeline; `role="list"`, arrow keys, `aria-current` | `gsap`; MIT + CC [S06] | 3.4 KB gz(src); reduced motion handled | **4**. Menu categories (starters, mains, ...) as expanding photo panels | COPY; confirm tap-to-expand on touch (U) |

### 4.6 3D carousels (the Dribbble ramen carousel is gone; `references/INDEX.md` keeps only "CSS 3D carousel idea, perspective + rotateY/translateZ")

| # | Component, source | What it does | Deps and licence | Cost | Fit and why | Adopt |
|---|---|---|---|---|---|---|
| 21 | **CircularCarousel**, ReactBits [page](https://www.reactbits.dev/components/circular-carousel) | 3D ring of images (CSS 3D, transforms computed in JS), bendable cards, momentum drag, snap, click to focus; `role="region"`, `aria-live`, keys; pauses offscreen | none; MIT + CC [S06] | 10.6 KB gz(src); **autoplay defaults to `'drift'`**: turn it off or add a pause control (WCAG 2.2.2, level A [S46]) | **4**. Closest to the lost ramen carousel idea; no WebGL needed | COPY TS-CSS, `autoplay` none, poster fallback |
| 22 | **DepthCarousel**, ReactBits [page](https://www.reactbits.dev/components/depth-carousel) | Cards recede into depth on a 3D rail (perspective 1400), drag/keyboard, `tablist` semantics; autoplay off by default | `gsap`; MIT + CC [S06] | 4.9 KB gz(src); reduced motion in JS and CSS | **4**. Dish-by-dish coverflow with real photos, GSAP only (matches our engine) | COPY |
| 23 | **CircularGallery**, ReactBits [page](https://www.reactbits.dev/components/circular-gallery) | Curved gallery in one WebGL2 canvas with its own shaders (no lib); drag/scroll/tab; caption + `aria-live`; DPR capped at 2; pauses offscreen | none; MIT + CC [S06] | 12.6 KB gz(src) + textures; **renders nothing if WebGL2 is missing** (no fallback) [S06] | **3**. Strongest bent-3D look but WebGL on low-end; only for a few hero stills | COPY + our static fallback grid |
| 24 | **BoxCarousel**, Fancy Components [source](https://github.com/danielpetho/fancy/blob/main/src/fancy/components/carousel/box-carousel.tsx) | A 3D box (CSS `perspective`, `rotateX/Y`) with image or video faces; drag with spring (damping 30, stiffness 200); `useReducedMotion` | `motion`, `cn`; MIT [S32] | 4.7 KB gz(src) + Motion | **4**. "One object, many states" (pins A and C idea): a box that turns to its QR face, menu face, chit face | COPY with attribution, or REIMPLEMENT with GSAP Draggable |

### 4.7 Dock and nav

| # | Component, source | What it does | Deps and licence | Cost | Fit and why | Adopt |
|---|---|---|---|---|---|---|
| 25 | **Dock**, ReactBits [page](https://www.reactbits.dev/components/dock) (alt: Aceternity Floating Dock) | macOS-style dock: neighbour magnification, launch bounce, badges, context menus; portal | none really (registry lists `react-dom@^19.0.0`, only `createPortal` is imported) [S06] | 50 KB source, 11.8 KB gz(src) | **3**. For our 5-step order-tracker nav (Scan, Order, Kitchen, Serve, Bill; `PLAN.md`) take the behaviour (magnify neighbours, launch bounce = our `tap`), not the component; magnification is desktop only | REFERENCE; build the tracker ourselves |

**Page transitions:** none of the four sources solves route transitions, and `/` is one page, so section transitions come from #16-#18. If sub-pages arrive: Next's view-transition guide needs React `<ViewTransition>` (React 19.3) and does not animate browser back/forward [S48]; on React 18 it is unavailable (U: not tested here).

## 5. Our jelly/bounce press + hover system (recommendation)

### 5.1 Decision

**Generate three spring tokens from physics (damping ratio zeta, frequency in Hz), ship them as CSS `linear()` easings, drive them with the individual `scale`, `translate`, `rotate` properties, and keep JS springs only where the target is continuous (magnet, tilt, drag, cursor).**

| Option | Verdict | Why |
|---|---|---|
| **CSS `linear()` generated from zeta/f** | **Chosen** | 0 KB JS; `linear()` is available across browsers since December 2023 [S42]; `scale` since August 2022 [S43]; Chrome's guidance: use `linear()` for springs and bounces, about 40 points for a spring, keep a `cubic-bezier` fallback, wrap in `prefers-reduced-motion`, avoid overshoot on opacity [S45]. A transition retargets from the current value, so hover-out mid-animation does not jump (reasoning) |
| Baked `@keyframes` + `linear` (RasoiDesk's way) | Only for one-shot pokes if wanted | Hand-keyed stops; restart from the first frame when interrupted (reasoning). We give a derived keyframe table below |
| GSAP (`elastic`, `back`, `CustomBounce`) | Use for scroll-linked and timeline moments | JS per element; CustomBounce is 1.1 KB gz and CustomEase 3.7 KB gz [S35] |
| Motion springs | Not for this | About 33 KB gz [S38], a second engine next to GSAP |

### 5.2 Three recipes (all numbers generated, reproducible with 5.3)

| Token | Use | zeta / f | Timing | Kick (start state) | Rebounds (computed) | Settled |
|---|---|---|---|---|---|---|
| `tap` | every button, chip, CTA, nav item, on press and release | 0.42 / 5.5 Hz (half-period 100 ms) | down 90 ms `cubic-bezier(.2,.9,.3,1)`; up 430 ms `--spring-tap` | `scale: 1.03 .94` (wider, flatter) | 100 ms: X 0.993, Y 1.014; 200 ms: X 1.002, Y 0.997; step peak 1.234 | within 0.5 percent by 341 ms; 430 ms total |
| `lift` | hover and `:focus-visible` on cards and tiles, fine pointers only | 0.66 / 3.4 Hz | 520 ms in and out, `--spring-lift` | `translate: 0 -8px; scale: 1.02` | peak 1.063 of travel at 196 ms (-8.5 px, scale 1.021), then -7.97 px | within 0.5 percent by 317 ms; 520 ms total |
| `jelly` | one signature object, success/confirm moments, at most about 3 places on the page | 0.34 / 3.6 Hz (half-period 148 ms) | kick instantly, release over 840 ms `--spring-jelly` | `scale: 1.07 .93; rotate: -1.2deg` | 148 ms: X 0.978, Y 1.022, rotate +0.39deg; 295 ms: X 1.007, Y 0.993, rotate -0.12deg; step peak about 1.32 | within 0.5 percent by 646 ms; 840 ms total |

Baked-keyframe equivalents (per-keyframe `animation-timing-function: cubic-bezier(.37,0,.63,1)`, an ease-in-out-sine; max error against the exact spring about 0.5 percent X and 1.0 percent Y for `tap`, 0.95 percent scale and 0.16deg for `jelly`, computed):

```
tap   (430 ms): 0% scale 1.03 .94 | 23% .993 1.014 | 47% 1.002 .997 | 70% 1 1.001 | 100% 1 1
jelly (840 ms): 0% scale 1.07 .93 rotate -1.2deg | 18% .978 1.022 .39deg | 35% 1.007 .993 -.12deg | 53% .998 1.002 .04deg | 70% 1.001 .999 -.01deg | 100% 1 1 0
```

### 5.3 Generator (own code, no dependencies; output below is exactly what it prints)

```js
// tools/springs.mjs : node tools/springs.mjs > src/site/spring.css
const step = (z, f, t) => {                       // unit step response of a damped spring
  const w = 2 * Math.PI * f, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t));
};
const lin = (z, f, ms, n = 24) => 'linear(' + Array.from({ length: n + 1 }, (_, i) =>
  i === 0 ? '0' : i === n ? '1' : `${step(z, f, (ms / 1000) * i / n).toFixed(3)} ${(100 * i / n).toFixed(1)}%`).join(', ') + ')';
const tokens = { tap: [0.42, 5.5, 430], lift: [0.66, 3.4, 520], jelly: [0.34, 3.6, 840] };  // [zeta, Hz, ms]
console.log(':root {');
for (const [k, [z, f, ms]] of Object.entries(tokens)) console.log(`  --spring-${k}: ${lin(z, f, ms)};`);
console.log('}');
```

```css
:root {
  --spring-tap: linear(0, 0.157 4.2%, 0.495 8.3%, 0.842 12.5%, 1.094 16.7%, 1.216 20.8%, 1.227 25.0%, 1.167 29.2%, 1.083 33.3%, 1.009 37.5%, 0.963 41.7%, 0.946 45.8%, 0.951 50.0%, 0.969 54.2%, 0.988 58.3%, 1.003 62.5%, 1.011 66.7%, 1.013 70.8%, 1.010 75.0%, 1.005 79.2%, 1.001 83.3%, 0.998 87.5%, 0.997 91.7%, 0.997 95.8%, 1);
  --spring-lift: linear(0, 0.087 4.2%, 0.278 8.3%, 0.495 12.5%, 0.693 16.7%, 0.848 20.8%, 0.957 25.0%, 1.022 29.2%, 1.054 33.3%, 1.063 37.5%, 1.058 41.7%, 1.046 45.8%, 1.032 50.0%, 1.020 54.2%, 1.010 58.3%, 1.003 62.5%, 0.999 66.7%, 0.997 70.8%, 0.996 75.0%, 0.996 79.2%, 0.997 83.3%, 0.998 87.5%, 0.999 91.7%, 0.999 95.8%, 1);
  --spring-jelly: linear(0, 0.251 4.2%, 0.742 8.3%, 1.147 12.5%, 1.316 16.7%, 1.269 20.8%, 1.118 25.0%, 0.975 29.2%, 0.904 33.3%, 0.906 37.5%, 0.951 41.7%, 0.999 45.8%, 1.028 50.0%, 1.032 54.2%, 1.020 58.3%, 1.003 62.5%, 0.992 66.7%, 0.989 70.8%, 0.993 75.0%, 0.998 79.2%, 1.002 83.3%, 1.003 87.5%, 1.003 91.7%, 1.001 95.8%, 1);
}
```

### 5.4 How it is wired

```css
@supports not (animation-timing-function: linear(0, 1)) {          /* old browsers: one overshoot beats none [S45] */
  :root { --spring-tap: cubic-bezier(.34, 1.56, .64, 1); --spring-lift: cubic-bezier(.34, 1.3, .64, 1); --spring-jelly: cubic-bezier(.34, 1.56, .64, 1); }
}
@media (prefers-reduced-motion: no-preference) {
  .rs-tap { transition: scale 430ms var(--spring-tap); }
  .rs-tap:active { scale: 1.03 .94; transition: scale 90ms cubic-bezier(.2, .9, .3, 1); }
  .rs-jelly { transform-origin: 50% 100%; transition: scale 840ms var(--spring-jelly), rotate 840ms var(--spring-jelly); }
  .rs-jelly.is-kicked { scale: 1.07 .93; rotate: -1.2deg; transition: none; }   /* JS: add class, read offsetWidth, remove class */
}
@media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) {
  .rs-lift { transition: translate 520ms var(--spring-lift), scale 520ms var(--spring-lift); }
  .rs-lift:hover, .rs-lift:focus-visible { translate: 0 -8px; scale: 1.02; }
}
@media (prefers-reduced-motion: reduce) {
  .rs-tap, .rs-lift, .rs-jelly { transition: opacity 120ms linear, background-color 120ms linear; }   /* a path, not a switch-off */
}
```

Rules of use (judgement unless a source is shown):
- Only compositor properties (`scale`, `translate`, `rotate`, `opacity`); never put an overshooting easing on `opacity` [S45]. `will-change` only while interacting.
- `(hover: hover) and (pointer: fine)` for lift, magnet, tilt and label cursor; touch gets `tap` only [S44]. Anchor squash at the bottom edge (`transform-origin: 50% 100%`) for things that sit on a surface (plates, cards on a table), centre for buttons.
- Frequency by size: chips and buttons 5-6 Hz, cards 3-3.5 Hz, big panels about 2.5 Hz (bigger = slower).
- Each token's duration is 20-35 percent longer than the time to settle within 0.5 percent (341 / 317 / 646 ms), so the end value is exact; shorten `ms` in the generator for a crisper feel. The generator samples 24 points; if a curve looks angular raise `n` to about 40 (Chrome's examples use roughly 40 for a spring [S45]).
- Do not stack two tokens on one element (the `transition` shorthand overrides): put `.rs-lift` on the outer node and `.rs-tap` on the inner one.
- Pair `tap` with the haptic tick from `src/lib/haptics.ts` (Android only, visual twin = the squash) per `design-site.md`.
- Hierarchy: `tap` everywhere, `lift` on cards, `jelly` rarely. RasoiDesk's own teardown lists "jelly fatigue" as a weakness (`references/rasoidesk.md`).
- Build a noindex dev page with sliders for zeta, f, kick and duration so the owner can tune the three tokens by feel (reasoning); the tokens are 3 lines in `tools/springs.mjs`.

### 5.5 Why write our own instead of copying RasoiDesk's keyframes

1. **Owner rules:** "Not a copy of RasoiDesk" (`RESUME-HERE.md`), and the "Do not" list of `design-site.md` starts with copying RasoiDesk; he likes the *feel* (hover and click bounce), not their CSS.
2. **No licence and a competitor:** we hold no licence for their CSS (U: their terms not checked); copying creates an identical signature next to a competitor.
3. **Their jelly is hand-keyed and uniform:** `jelly {28% scale 1.1 .9; 44% .93 1.07; 60% 1.04 .96; 76% .99 1.01}` over 0.7 s plus `--spring: cubic-bezier(.3,1.5,.5,1)` (`references/rasoidesk.md`). Fitting the four peaks (+0.10, -0.07, +0.04, -0.01 at 196/308/420/532 ms) gives about 4.5 Hz and zeta about 0.2, with irregular decay ratios 0.70 / 0.57 / 0.25 (our derivation from the teardown excerpt, U against their live CSS). One wobble for every element is exactly the "jelly fatigue" the teardown flags.
4. **Roles, not one wobble:** three tokens by job, scalable by element size, with reduced-motion and touch policy built in.
5. **Reproducible and tunable:** a 12-line generator and three numbers per token; if the owner says "thoda kam wobble", change zeta, not 40 keyframes.
6. **Interruptible:** transitions retarget; baked keyframes restart (reasoning).

## 6. Avoid list

| Avoid | Why | Evidence |
|---|---|---|
| **Glow, aurora, gradient-text, particle families**: ReactBits Aurora, Soft Aurora, Particles, Antigravity, Galaxy, Lightning, Light Rays, GradientText, ShinyText, GlitchText, FuzzyText, ParticleText, GhostCursor, GlowCursor, SwarmCursor, SplashCursor, ElectricBorder, LaserFlow, NeonLogo, StarBorder; Aceternity Aurora Background, Background Beams (+collision), Lamp, Sparkles, Meteors, Vortex, Wavy Background, Spotlight, Glowing Effect, Google Gemini Effect, Hover Border Gradient, Colourful Text, Shooting/Glowing Stars | The owner's bar is "0% AI slop"; `design-site.md` lists "gradient or glow orbs" as slop tell number 1 | [S03, S16]; `.agents/rules/design-site.md` |
| **Pixel, retro, HUD**: PixelTransition, PixelSwap, PixelTrail, PixelBlast, PixelCard, TextType, DecryptedText, ScrambledText, ASCIIText, FaultyTerminal, CRTWarp, Crosshair | He hated "pixel-art machine with HUD". **TargetCursor** is technically excellent (fine-pointer gate, reduced motion) but reads as HUD: only if reskinned as a camera focus bracket on one CTA (judgement) | [S03, S06]; `strategy/taste-rules.md` |
| **Heavy WebGL / three for decoration**: BlobCursor (three, 33.7 KB source), Lanyard (three), ModelViewer (R3F 9 + drei 10), FluidGlass and SplashCursor (own WebGL2, about 54 KB and 37 KB of source) | three about 179 KB gz [S37]; low-end Android; ModelViewer needs React 19 (R3F 9); CircularGallery (#23) is the only WebGL piece we keep, with a fallback | [S06, S37] |
| **Recognisable template demos**: Aceternity 3D Card Effect, Wobble Card, Hero Parallax, Container Scroll Animation, Macbook Scroll, Text Generate Effect, Typewriter Effect, Infinite Moving Cards, Animated Testimonials | Instantly read as "Aceternity demo"; the testimonial ones tempt invented proof, which is banned | [S16]; `design-site.md` |
| **RasoiDesk overlap**: ReactBits SplitFlapText, TearTicket (a torn ticket stub, close to RasoiDesk's KOT tickets), PillNav and GooeyNav (pill nav morph) | Owner: do not redo their nav pill, KOT/receipt/khata, split-flap tour | [S03]; `RESUME-HERE.md`, `references/rasoidesk.md` |
| **Hijack and auto-motion defaults**: ScrollStack default wheel `preventDefault`; CardSwap `autoplay = true`; CircularCarousel `autoplay = 'drift'` | Native scroll rule; WCAG 2.2.2 (A): moving content that starts automatically needs pause/stop/hide [S46] | [S06] |
| **Cursor hiding page-wide**: Motion Primitives `Cursor` (`document.body.style.cursor = 'none'`), TargetCursor `hideDefaultCursor`, Aceternity Following Pointer (`cursor: none`, Figma-style coloured arrow + name tag) | Low-vision and motor users need the system cursor | [S33, S06, S15] |
| **Aceternity free code as written**: `magnetic-button` (setState per mousemove, v4-only colour variable), `direction-aware-hover` and `glare-card` (`console.log`), `lens` (state per mousemove), 0 of 39 with reduced motion | We would rewrite them anyway, and the licence keeps the source out of our public repo | [S15, S12] |
| **Paid bundles for now**: ReactBits Pro $129-349, Aceternity All-Access $169-1,590 | Cannot read source before paying (U); single-developer licences; this is what every template site ships; revisit only for a named gap | [S09, S10, S13] |
| **21st.dev items with `License: unknown`**, or any item we cannot read without an API key | No licence to rely on; ToS bans unauthorised redistribution | [S20, S23] |
| **Jitter free-plan exports as site visuals** | Jitter watermark and 720p/30fps cap | [S26] |
| **CLI side effects**: `@hugeicons/*`, `@tabler/icons-react`, `react-dom@^19` coming in with copied components | Dependency creep and a React 18 conflict (section 8) | [S06, S15] |
| **April Zhu Picture This** | Mac + Chrome only, personal use free, commercial paid; not a motion library | [S49] |

## 7. What Jitter's templates really are

| Question | Answer |
|---|---|
| What is Jitter? | A browser-based motion-design editor ("collaborative motion design tool") [S31]. It also lists "300+ animation templates" and "Animated components" as free features [S26]. |
| What is a template? | A Jitter project file inside their editor. The template page shows price Free, duration (4 s for Button: Hover Effect), ratio (4:3) and one button, **"Remix for free"**, which leads to login; it states no export formats and no licence text [S30]. So it is **not a downloadable asset or code**; you sign in, remix, then export. (We did not sign in.) |
| Lottie, MP4, or both? | Export formats: free plan "Video, GIF, Lottie export" at 720p/30fps; Pro adds ProRes and WebM, 1080p/60fps, no watermark; Max adds 4K at 120fps plus transparent, batch and frame-by-frame export [S26]. The gallery page claims free export of "GIF, MP4, MOV, WebM, and Lottie" at 480p or 720p, which **contradicts** the pricing page (WebM is Pro there): trust the pricing page [S25, S26]. |
| Watermark | Pricing page: the "No watermark" row starts at Pro, and the feature list says upgrading lets you "remove the Jitter watermark" [S26]. Whether a free Lottie JSON also carries it: (U). |
| Lottie limits | Properties with no Lottie equivalent (for example AI effects, blend modes) "get skipped"; easing can differ between players; flipped (negative-scale) elements can render wrong; Jitter's own preview uses lottie-web with the SVG renderer [S28]. The 2022 beta changelog said text animations and masks fell back to a fade and donuts/pies were unsupported (historical, current state U) [S29]. Test every export in the real player. |
| Editable in their app? | Yes, after login, via Remix [S30]. Not editable as code. |
| Licence | Help-center article: templates are "free to remix, transform, and build upon for any purpose, even commercially", no attribution, no extra permission; you may publish or sell the final animations you make; templates by outside creators on other platforms "may impose additional license terms"; you keep rights to your own content [S27] (read in full 2026-12-05; the article is dated 2026-08-24; wording verified, V8). The gallery credits some creators (Rico, Fons Mans, Studio Size): their per-template terms are (U) [S25]. The full Terms page returned only its title in our fetch, so it is **unread** [S31]. |
| Usable on a site? | **Technically yes, strategically no.** (a) Lottie JSON needs a player: lottie-web light 46.5 KB gz or full 76.1 KB gz [S41]; (b) MP4/WebM loops in a muted `<video>`. But they are fixed timelines: **no hover/press physics, so they cannot be our jelly system**; subject matter is fintech/iOS/AI-prompt UI (The Vault payments, The Prompt chat, iOS notifications, Revenue App) which is off-brand for a film-led restaurant story; free exports are watermarked and 720p. |
| Good uses | (1) Study timing and easing of micro-interactions (Button: Hover Effect, Liquid Glass Toggle). (2) If the owner buys Pro, a loader or success-tick loop he authors himself. (3) Our default for custom Lottie remains the LottieFiles route already in `research/ai-media-tools-2026-12.md`. |

## 8. Risks and rules

| Risk | Detail | Rule |
|---|---|---|
| **Licence notices** | ReactBits: keep the copyright and permission notice "in all copies or substantial portions" [S01]; Commons Clause: no selling, sublicensing or republishing components "alone, in a bundle, or as a ported version" [S01], so the vendor folder stays inside the site app, never an npm package, registry or "Restonu UI kit". A public repo looks fine for ReactBits because the licence grants distribution "as part of an application, website, or product" [S01] (our reading, not legal advice). Aceternity: no source in git [S12]. 21st.dev: keep the author's licence and credit [S20]. GSAP: licence text read only in secondary copies, primary page blocked [S51, V9]. | `THIRD_PARTY_NOTICES` + header comment in every copied file + a verbatim `LICENSE.md` copy in the vendor folder. Not legal advice. |
| **Dependency creep** | 14 of 95 ReactBits components pull hugeicons for demo content; 3 list `react-dom@^19.0.0` [S06]; Aceternity pulls `@tabler/icons-react` and `cn()` [S15]; tailwind-merge 3.x dropped Tailwind v3 support [S40]; Motion + GSAP together about 61 KB gz [S35, S38]. | Hand-copy, delete demo imports, pin exact versions, one engine (GSAP) + CSS; if Motion is ever allowed use `LazyMotion` + `m` (about 5 KB + 24 KB [S38]). |
| **React 19-only** | ReactBits ModelViewer (R3F 9, drei 10, `ref` prop) [S06]; Next `<ViewTransition>` needs React 19.3 [S48]; Pro "built for React 19" [S09]; registry metadata `react-dom@^19` [S06]. | Run every copied component in the real React 18 app, dev and prod build. |
| **Tailwind drift** | TW variants with trailing `!` (4 of 95); Aceternity `var(--color-blue-500)`; Pro TW = v4 [S06, S15, S09]. | Use `-CSS` variants; no Tailwind in vendored files. |
| **Reduced motion** | ReactBits 88 of 95 have it; GradualBlur, BubbleMenu, DomeGallery, StaggeredMenu do not; Aceternity 0 of 39 [S06, S15]. WCAG 2.3.3 (AAA): interaction-triggered motion can be disabled [S47]. | Reduced motion is a path (crossfade/opacity stay, pins/parallax/3D stop) per `design-site.md`; visible "motion band karo" toggle. |
| **Focus and keyboard** | Hover-only reveals (Direction Aware Hover, Lens) have no keyboard path [S15]; ReactBits carousels do [S06]. SplitText adds `aria-label` automatically [S36]; Counter ships a screen-reader span [S06]. | `:focus-visible` parity for every hover effect; targets at least 44 px; check that split text keeps one readable label. |
| **Touch devices** | Magnet, TargetCursor, TiltedCard gate touch [S06]; ImageTrail listens to `touchmove`; Aceternity and Motion Primitives have no gate [S06, S15, S33]. `pointer: fine` = accurate pointer such as a mouse; `coarse` = finger [S44]. | Cursor, magnet, tilt, lift, trail: `(hover: hover) and (pointer: fine)` only. Touch gets `tap`, scroll-driven scenes, and haptics. |
| **Auto motion** | WCAG 2.2.2 (A): auto-moving content needs pause/stop/hide [S46]; CardSwap and CircularCarousel autoplay by default [S06]. | Autoplay off or a visible pause; none over 5 s without it. |
| **Low-end performance** | GradualBlur 8 backdrop layers; CircularGallery WebGL2 with no fallback; Lens repaint; ImageTrail DOM nodes [S06, S15]. | Performance is the later Q pass (D-07), but keep fallbacks (poster, static grid) from day one. |
| **Provenance** | ReactBits README admits inspiration from public examples [S02]. | Keep upstream URL in each header; prefer simple own-logic components; log each copy. |
| **Blocked or unread sources** | gsap.com licence page (bot check), jitter.video/terms (title only), reactbits.dev demo tabs (client-rendered), 21st.dev source (API key). | Re-read the first two by hand before launch. |

## 9. Adoption procedure and owner questions

1. Folder `src/site/ui/vendor/react-bits/<Name>/` plus a verbatim copy of ReactBits `LICENSE.md`; first line of each file: `/* React Bits, MIT + Commons Clause, (c) 2026 David Haz, https://github.com/DavidHDev/react-bits, adapted for Restonu */`.
2. Fetch the file text from the registry JSON or `src/ts-default/<Category>/<Name>/` with curl or git (not the CLI), so `package.json` is never touched behind our back.
3. Edit: delete demo icon imports, replace hard-coded springs with the three tokens, add fine-pointer and reduced-motion gates where missing, set autoplay off, keep `'use client'`.
4. Add dependencies by hand with exact versions (GSAP 3.15.x is current on npm [S34]; Motion only if approved).
5. Test on React 18 (dev and production build), reduced motion on, keyboard only, and a real low-end Android phone.
6. Add a row (source URL, licence, date, edits) to a vendor log in `docs/website/research/`.

**Questions for the owner (defaults in brackets):** (a) Accept that no Aceternity/21st.dev source goes into the public repo [yes]. (b) Allow Motion as a second animation engine [no]. (c) Create a free 21st.dev account himself to read the two restaurant carousels (2 copies per day) [no]. (d) Use Jitter at all [no, unless he wants to author his own Lottie; prices were not captured]. (e) Tune the three spring tokens on the dev page by feel [yes].

## 10. What we could not verify

- gsap.com/standard-license: bot check, primary page unread (re-tried 2026-12-05). The npm README and the npm `license` field were read [S34, S51]; the licence text was read only in two secondary copies (V9).
- ReactBits demo/code tabs: client-rendered; we used the registry JSON, which is the CLI payload [S11, S06]. The 95 components are our candidate set, not all 223.
- ReactBits Pro source, Aceternity Pro blocks and interactions (HTTP 401), 21st.dev source (API key): unread. Pro Tailwind/React claims are vendor statements (U).
- 21st.dev Tailwind, React and dependency data for most items; the ToS wording was a fetch-tool summary and has since been read in full (V7).
- Jitter: terms page body, template-level creator licences, whether a free Lottie carries the watermark, paid prices.
- Real-device cost (low-end Android) of every component: not measured; sizes are source gzip, not shipped bundles. GSAP `quickTo` and ScrollTrigger velocity are named from memory (U).
- WebSearch was used only to discover URLs (Jitter help center, 21st.dev component pages, Chrome and Next.js guides); each cited fact was then read on the page itself, except where marked "fetch summary".
- Owner's other named tools, not part of this file's scope: Google Flow and other free video tools (see `research/ai-media-tools-2026-12.md`).

## 11. Source index (all accessed 2026-12-05)

| Code | Source |
|---|---|
| S01 | ReactBits LICENSE.md, read in full: https://raw.githubusercontent.com/DavidHDev/react-bits/main/LICENSE.md |
| S02 | ReactBits README.md, read in full: https://raw.githubusercontent.com/DavidHDev/react-bits/main/README.md |
| S03 | ReactBits llms.txt (component catalogue, Pro notes): https://reactbits.dev/llms.txt |
| S04 | GitHub API, repo and commits: https://api.github.com/repos/DavidHDev/react-bits |
| S05 | Repo file tree (folder counts, source paths): https://api.github.com/repos/DavidHDev/react-bits/git/trees/main?recursive=1 |
| S06 | Registry JSON, 95 components scanned by script (deps + full source), the shortlisted ones read closely: https://raw.githubusercontent.com/DavidHDev/react-bits/main/public/r/Magnet-TS-CSS.json (pattern `<Name>-TS-CSS.json`, `<Name>-TS-TW.json`) |
| S07 | ReactBits site package.json: https://raw.githubusercontent.com/DavidHDev/react-bits/main/package.json |
| S08 | https://reactbits.dev/get-started/installation |
| S09 | ReactBits Pro facts and pricing: https://pro.reactbits.dev/llms.txt |
| S10 | ReactBits Pro licence (agreement v2.2, read in full 2026-12-05): https://pro.reactbits.dev/license |
| S11 | https://www.reactbits.dev/animations/target-cursor (client-rendered; static text only) |
| S12 | Aceternity licence, read in full: https://ui.aceternity.com/licence |
| S13 | Aceternity pricing: https://ui.aceternity.com/pricing |
| S14 | Aceternity registry index: https://ui.aceternity.com/registry.json |
| S15 | Aceternity item JSON, 39 free items read, 11 Pro items probed (HTTP 401): https://ui.aceternity.com/registry/wobble-card.json (pattern `<slug>.json`) |
| S16 | https://ui.aceternity.com/components |
| S17 | https://ui.aceternity.com/components/wobble-card |
| S18 | https://ui.aceternity.com/docs/install-nextjs |
| S19 | https://21st.dev |
| S20 | 21st.dev Terms (last updated July 20, 2026; read in full 2026-12-05): https://21st.dev/terms |
| S21 | https://21st.dev/pricing |
| S22 | https://21st.dev/llms.txt |
| S23 | Component `.md` pages and tag listings, e.g. https://21st.dev/@kevingirelli/components/magnetic.md , https://21st.dev/community/components/s/cursor.md |
| S24 | https://21st.dev/@danielpetho/components/stacking-cards , https://21st.dev/@kedhareswer/components/dish-orbit-carousel |
| S25 | https://jitter.video/templates/ui-elements/ |
| S26 | https://jitter.video/pricing/ |
| S27 | https://help.jitter.video/en/articles/16599058-templates-ownership-and-licensing |
| S28 | https://help.jitter.video/en/articles/15252376-my-export-is-showing-an-error |
| S29 | https://jitter.video/changelog/2022-04-20-lottie-export |
| S30 | https://jitter.video/template/button-hover-effect/ |
| S31 | https://jitter.video/terms/ (title only) |
| S32 | Fancy Components, LICENSE + sources: https://github.com/danielpetho/fancy |
| S33 | Motion Primitives, licence API + sources: https://github.com/ibelick/motion-primitives |
| S34 | GSAP npm README and metadata: https://cdn.jsdelivr.net/npm/gsap@3.15.1/README.md , https://registry.npmjs.org/gsap/latest |
| S35 | GSAP dist sizes, gzip -9 measured locally: https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/ |
| S36 | GSAP SplitText source: https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/SplitText.js |
| S37 | three 0.180.0 sizes: https://cdn.jsdelivr.net/npm/three@0.180.0/build/ |
| S38 | Motion bundle-size docs (vendor): https://motion.dev/docs/react-reduce-bundle-size |
| S39 | npm metadata: https://registry.npmjs.org/motion/12.23.12 , https://registry.npmjs.org/next/15.5.29 , https://registry.npmjs.org/tailwind-merge/latest |
| S40 | https://github.com/dcastil/tailwind-merge/releases/tag/v3.0.0 |
| S41 | lottie-web 5.13.0 sizes: https://cdn.jsdelivr.net/npm/lottie-web@5.13.0/build/player/ |
| S42 | https://developer.mozilla.org/en-US/docs/Web/CSS/easing-function/linear |
| S43 | https://developer.mozilla.org/en-US/docs/Web/CSS/scale |
| S44 | https://developer.mozilla.org/en-US/docs/Web/CSS/@media/pointer |
| S45 | https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/physics-based-easing |
| S46 | https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html |
| S47 | https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html |
| S48 | Next.js view transitions guide (lastUpdated 2026-11-16): https://nextjs.org/docs/app/guides/view-transitions |
| S49 | https://april-zhu.com/picturethis |
| S50 | Local: `package.json`, `docs/website/references/rasoidesk.md`, `docs/website/references/INDEX.md`, `docs/website/strategy/taste-rules.md`, `.agents/rules/design-site.md`, `docs/website/PLAN.md`, `docs/website/RESUME-HERE.md`; `gh repo view` (visibility PUBLIC) |
| S51 | https://gsap.com/standard-license/ (blocked by a bot check on 2026-12-05; text read in two secondary copies: https://scancode-licensedb.aboutcode.org/gsap-standard-no-charge-2025.html and https://open.windriver.com/info/uni-license-list/licenses/gsap-standard-no-charge-2025.html, V9) |

## Verification (2026-12-05)

Adversarial second-reader check. Scope: the ten claims in this file that most affect a purchase or an adoption (a licence statement, a price, a free-tier limit, a watermark rule, a dependency or React-version requirement). Each primary source was fetched again on 2026-12-05 as plain text (curl or WebFetch, read-only; no account created, nothing installed, no third-party code run; the only code executed was our own Node one-liners that parse the fetched text). **confirmed** = the source says this. **corrected** = the statement was overstated or wrong and was fixed in place (a `[V#]` tag marks the spot). **unclear** = not re-verifiable at the primary source, stays (U).

**Result: 8 confirmed, 1 corrected (V7), 1 unclear (V9). None of the ten decisions in section 1 changes.** Three conclusions got firmer: the warning against the shadcn CLI (V3: registry-wide there are 5 components with `react-dom@^19.0.0` and 28 with hugeicons, against 3 and 14 inside the 95-set), the case against ReactBits Pro while our repo is public (V2: the licence names open-source repositories, and sales are final), and the GSAP licence risk (V9: the text is now read, though not at gsap.com).

### The ten claims

| # | Claim as written | Primary source re-opened | Verdict | What the source says on 2026-12-05 |
|---|---|---|---|---|
| V1 | ReactBits free is "MIT + Commons Clause", (c) 2026 David Haz; use allowed "as part of an application, website, or product"; no selling, sublicensing or redistributing the components themselves (alone, in a bundle, ported); the notice stays in copies [S01] | `LICENSE.md` on raw.githubusercontent.com (HTTP 200); GitHub repo API | confirmed | Title, copyright line and every quoted phrase match verbatim, including "so long as you do not sell, sublicense, or redistribute the components themselves-whether alone, in a bundle, or as a ported version" and the tools, sounds and exports paragraph ("You may not sell or redistribute the exports on their own ... such as a sound, texture, background, or template pack"). GitHub licence field: `other` / `NOASSERTION`, repo public. README repeats "MIT + Commons Clause, free for personal and commercial use". The reading "a public repo is fine" stays our judgement: the clause forbids redistributing "the components themselves", and only the licensor can say whether a vendor folder in a public site repo counts. |
| V2 | ReactBits Pro: Starter $129, Pro $249, Ultimate $349 one-time (annual $99 / $149 / $199); one developer, unlimited client and own projects; forbids resale, publishing in open-source repos, UI-kit/template/library packs, AI training; "built for React 19 + Next.js 16 (works back to React 18)", Tailwind 4 or vanilla CSS [S09, S10] | `pro.reactbits.dev/llms.txt`; homepage text; `/license` (agreement v2.2, effective 2026-09-11, read in full) | confirmed (wording tightened) | Prices: llms.txt table and homepage both show $129 / $249 / $349 "one-time payment"; annual $99 / $149 / $199 are in llms.txt (the homepage toggle is client-side, so not seen there). llms.txt: "Built for React 19 + Next.js 16 (works back to React 18 / Next.js 14)" and "Tailwind CSS 4 (Tailwind variant) or vanilla CSS". Licence: one developer (sec. 2.1), unlimited client and own projects (2.2); 2.4 bans making the Product available "including as part of open source repositories" and building "template packs, UI kits, component libraries" from it; 2.5 bans AI training and published datasets only for models whose outputs are "made available to others" and expressly allows coding agents, so "AI training" was too broad a shorthand. New for a buyer: all sales final (6.2); a refund ends the licence and requires deleting every copy, repo copies included (6.4); an annual price stays locked while the subscription stays active (6.2). Our repo is public, so committing Pro components would breach 2.4 (our reading): "not recommended now" stands. |
| V3 | The registry lists `react-dom@^19.0.0` for 3 components and `@hugeicons/*` for 14 of the 95 scanned; only ModelViewer is React-19-bound; 4 TW variants use v4 trailing `!` [S06] | All 223 `public/r/*-TS-CSS.json` and all 223 `*-TS-TW.json` files (HTTP 200), re-scanned; npm registry for R3F | confirmed (scope made explicit) | The 95-set cannot be rebuilt from this file, so the whole registry was scanned. Every named item checks out: Dock, Masonry, TargetCursor list `react-dom@^19.0.0`; CardSwap, Carousel, MagicBento, Stepper list hugeicons; ModelViewer lists `@react-three/fiber@^9.3.0` and drei `^10.7.4` (R3F 9.3.0 peers `react ^19.0.0`, see V10). Registry-wide the numbers are larger: `react-dom@^19.0.0` 5 (also Shredder, WarmTooltip), hugeicons 28, motion 28, gsap 18, ogl 10, three 6, no dependencies 135 of 223; 11 TW files use v4 trailing `!` (the 4 named plus BellToggle, CallChip, CodeSlots, FolderFloat, RefineFrame, StatusMark, SwipeRow). The five `react-dom` users import only `createPortal` or `flushSync`, both present in React 18. No React-19-only API appears in any of the 223 sources (the `use(` hits in GlowCursor and Shredder are local helper functions, WarpText is a type name, GlassSurface a loop destructure); ModelViewer is the one React-19 component. Decision 4 stands, and is stronger. |
| V4 | Aceternity Licence: one licence for free and Pro; forbids re-distributing "the Item ... or its source files"; no attribution clause; our repo is public [S12, S50] | `ui.aceternity.com/licence` (HTTP 200, read in full); pricing FAQ; `gh repo view` | confirmed (one nuance) | Text: "You cannot re-distribute the Item as a stock image or its source files, regardless of modifications" (the elision in our quote is fair); no marketplace sale, no template creation for sale; the Overview covers "each item available for purchase or download" with no free/Pro split; no attribution clause. `gh repo view`: `Milan-Baldaniya/Restaurant_Management-`, visibility PUBLIC. Nuance: the pricing FAQ words the same ban as "resell or redistribute the source files, or use them to make themes, templates or component libraries for sale on a marketplace", so "a public repo breaches it" is a conservative reading (judgement), not text. Keeping Aceternity source out of git stays the safe rule. |
| V5 | Aceternity: $169 for 1 year (regular $249), $199 lifetime (regular $299), Team $1,590 (regular $1,990), all one-time [S13] | `ui.aceternity.com/pricing` (HTTP 200) | confirmed | Same six numbers. Also on the page: Team = up to 10 people; "no subscription and no automatic renewal" (the 1-year licence is renewable); free plan "100+ free components", "Free for personal and commercial projects"; paid side "200+ premium Blocks", "15+ ready-to-use Templates", "5 full landing Pages", "19 Interactions". |
| V6 | 21st.dev free plan = 2 component code retrievals, copies or installs per day across web, MCP and CLI; Builder $6/mo billed yearly, $8/mo billed quarterly [S21, S22] | `21st.dev/llms.txt`; `21st.dev/pricing.md` (markdown twin of the pricing page) | confirmed | llms.txt: "2 component code retrievals, copies, or installs per day total across Web, MCP, and CLI". pricing.md: Free "2 free copies / day"; Builder "$6/mo billed yearly, $8/mo billed quarterly ... unlimited component/theme/template installs", with no AI credits (Builder + AI is $15 to $80 per month, not needed). pricing.md says the signed-in rate is shown on the live page, so the live price may differ by account. Component pages repeat "Free accounts get a limited number of installs per day". ToS sec. 4.1: payments are non-refundable. |
| V7 | 21st.dev has no blanket licence; each page has a `License:` field (`MIT`, `mit`, `unknown`); the ToS "gives no copy licence of its own and bans unauthorised redistribution" [S20, S23] | 8 component `.md` pages; `21st.dev/terms` (last updated July 20, 2026, read in full) | corrected (wording) | Licence fields confirmed: kevingirelli/magnetic `MIT`, danielpetho/stacking-cards `MIT`, ibelick/tilt `mit`, ibelick/cursor `mit`, kedhareswer/dish-orbit-carousel `mit`, kedhareswer/3d-curved-carousel `mit`, dillionverma/smooth-cursor `unknown`, starc007/be-ui-bouncy-accordion `unknown`. ToS sec. 2: content is "the sole and exclusive property of their respective authors and 21st Labs Inc." and "Users are granted access to view and use the content solely through the official 21st.dev platform"; sec. 3 bans redistributing, selling or licensing "without authorization", republishing media, copying components to other sites without a visible link back, scraping and AI training. So "no copy licence of its own" overstated the text: the ToS grants access to view and use via the platform and states no licence to copy or modify, which leaves the author's licence in charge. Fixed in the section 1 table; the rule "MIT items only, from their open GitHub origin" is unchanged. Whether code is visible without an API key stays (U): the `.md` pages say an API key is required. |
| V8 | Jitter: free plan exports Video, GIF, Lottie at 720p/30fps; the watermark goes only from Pro up; templates are "free to remix ... even commercially", no attribution; the gallery page's free-export claim contradicts the pricing page [S25, S26, S27] | `jitter.video/pricing/`; `/templates/ui-elements/`; help-center article "Templates, ownership, and licensing" (dated August 24, 2026, read in full) | confirmed (one free-tier limit was missing) | Pricing page: Free = "Unlimited drafts", "3 workspace files", "Video, GIF, Lottie export", "720p, 30fps export", "Limited AI credits"; the "No watermark" row lists Pro, Max, Ultra and Enterprise; FAQ: upgrade "to remove the watermark from your exported files"; ProRes and WebM from Pro; transparent, frame-by-frame, batch and 4K/120fps from Max. Gallery page: "GIF, MP4, MOV, WebM, and Lottie" in "480p or 720p" (the contradiction stands) and 65 unique template links (69 anchors). Help center: templates are "free to remix, transform, and build upon for any purpose, even commercially", "No attribution is required, and no additional permission is needed", outside creators "may impose additional license terms". Added to section 2.4: the 3-file cap. Pro, Max and Ultra prices are filled in by JavaScript (the static HTML shows "--"), so they stay (U), as does whether a free Lottie carries the watermark. |
| V9 | GSAP is free including SplitText, Draggable, Inertia, even commercially (npm README); `license` points to the "no charge" licence; the full text is unread [S34, S51] | jsDelivr `gsap@3.15.1` README and `package.json`; npm registry; Webflow blog; gsap.com licence URLs (bot check); two secondary copies of the text | unclear (U; README confirmed, primary licence page still unread) | README: "GSAP is now 100% FREE including ALL of the bonus plugins like SplitText, MorphSVG ... even for commercial use"; `license`: "Standard 'no charge' license: https://gsap.com/standard-license."; Webflow: free "including the previously paid Club plugins" and "expanding the standard license to cover commercial use". `gsap.com/standard-license/` and `/community/standard-license/` still return "One moment, please..." to curl and WebFetch; the GSAP GitHub repo has no licence file (API: null). The text (effective April 30, 2025) is readable in two identical secondary copies, ScanCode LicenseDB and Wind River: "Permitted Uses" cover "any website, web application, or digital interface"; "Prohibited Uses" are only tools "that allow users to build visual animations without code" that compete with Webflow's visual animation building; Webflow may terminate for breach and may update the licence, but promises no "material degradation" and lets you keep using older versions. A restaurant site and ordering app is not such a tool (judgement). Keep (U) for the primary text, pin GSAP versions, and re-read gsap.com by hand before launch. |
| V10 | Next 15.5.29 and motion 12.23.12 accept React 18; R3F 9 needs React 19; tailwind-merge v3 drops Tailwind v3, npm latest 3.7.3; Next's `<ViewTransition>` guide needs React 19.3 [S39, S40, S48, S06] | `registry.npmjs.org` (next 15.5.29, motion 12.23.12, @react-three/fiber 9.3.0 and 8.17.10, drei 10.7.4, tailwind-merge); GitHub release v3.0.0; `nextjs.org/docs/app/guides/view-transitions` | confirmed | next 15.5.29 peers: react and react-dom `^18.2.0`, a 19 release-candidate pin, or `^19.0.0`. motion 12.23.12 peers: react and react-dom `^18.0.0` or `^19.0.0`, both optional. R3F 9.3.0 peers `react ^19.0.0` (8.17.10: `>=18`); drei 10.7.4 peers `react ^19`. tailwind-merge v3.0.0 notes: "This release drops support for Tailwind CSS v3"; latest 3.7.3 (published 2026-12-01); npm tag `tailwind-merge-2` is 2.6.2, which fills the earlier "exact version U". Next guide: "React 19.3 includes the `<ViewTransition>` component" and "Browser history navigation does not trigger these animations". |

### Also re-checked (not counted in the ten)

- **B1, Aceternity registry [S14, S15, S18].** `registry.json` lists 322 items: 114 `registry:ui`, 189 `registry:block`, 19 `registry:component` (counts confirmed). All 114 free `registry:ui` files answer HTTP 200; all 19 "interactions" answer 401; of the 189 blocks 182 answer 401 and 7 demo blocks (cards-demo-1 to -3, features-section-demo-1 to -3, background-lines) are public. Of the 114 free items, 83 import `motion/react`, 13 use `@tabler/icons-react`, 7 use v4 `var(--color-*)`, 4 leave `console.log` (direction-aware-hover, glare-card, file-upload, sticky-banner) and 5 handle reduced motion. The install page says the Pro templates are "Next.js 15, Tailwind CSS v4 and Motion".
- **B2, ReactBits shortlist and folder counts [S05, S06].** Re-counted: Animations 39, Backgrounds 68, Components 48, Micro 35, TextAnimations 33 = 223. For the 19 shortlisted ReactBits files that have a size in section 4, gzip -9 of the source agrees with the doc within 0.1 KB. Reduced-motion flags match for every shortlisted file (GradualBlur has none) and for the seven named exceptions (BubbleMenu, DomeGallery, GlassSurface, GradualBlur, PixelTrail, Ribbons, StaggeredMenu); across all 223, 13 lack it (the seven plus BorderGlow, ColorBends, CurvedInput, EvilEye, LineSidebar, OptionWheel). Defaults confirmed in source: CardSwap `autoplay = true`, CircularCarousel `autoplay = 'drift'`, DepthCarousel `autoplay = false`, ScrollStack `smoothScroll = true` and `useWindowScroll = false` with a non-passive `wheel` listener whose handler returns before `preventDefault()` when `smoothScroll` is false. All 223 files start with `'use client'`.
- **B3, engine weights [S35, S37, S38, S41].** All 13 engine files re-downloaded from jsDelivr: minified sizes match to the byte; gzip -9 (Node zlib) is within 1.3 percent of section 3 (gsap core 28,511 B against 28,448 B; three 180,055 B against 179,261 B; lottie-web 46,584 and 76,318 B against 46,460 and 76,122 B). Motion docs: `motion` "around 33kb", `m` with `LazyMotion` "just over 5kb", `domAnimation` "+24kb", `useAnimate` mini "3.3kb".
- **B4, browser support [S42, S43, S48].** MDN browser-compat-data: `linear()` Chrome 113, Firefox 112, Safari 17.2; `scale` Chrome 104, Firefox 72, Safari 14.1; consistent with "since December 2023" and "since August 2022".
- **B5, other MIT libraries [S32, S33].** Fancy Components `LICENSE`: MIT, "Copyright (c) 2024 Daniel Petho". Motion Primitives `LICENCE.md`: MIT, "Copyright (c) 2024 ibelick". GitHub's API reports `mit` for both.
- **B6, April Zhu Picture This [S49].** "Works in Claude Code, Codex and Gemini CLI on a Mac with Google Chrome"; "Is it free? Yes, for personal use and for fun"; commercial use needs "All Access"; a direct "Download skill (.zip)" link and a curl install line, no email form. The owner's machine runs Windows 11, so the Mac and Chrome requirement is not met (judgement).
- **B7, ReactBits README and site [S02, S04, S07].** README: "215+ free animated components"; "draws inspiration from publicly available code examples ... open an issue to request credit"; licence line "MIT + Commons Clause, free for personal and commercial use". Site `package.json`: react and react-dom `^19.0.0`, tailwindcss `^4.0.3`, motion `^12.23.12`, gsap `^3.13.0`, three `^0.180.0`. GitHub: 53,497 stars (53,496 on the first read), last push 2026-12-03.

### Edits made in this pass

Section 1: 21st.dev verdict cell [V7, wording corrected]; decision 4 [V3, counts scoped]. Side-by-side table: Aceternity delivery cell [B1]. Section 2.1: category counts [B2]; Pro-only parts licence [V2]; dependency counts [V3]; React 18 row [V3]. Section 2.2: ToS line [V7]. Section 2.3: delivery [B1]; dependencies, tailwind-merge pin [V10]; Tailwind row [B1]; quality row [B1]. Section 2.4: Jitter free plan [V8]. Section 3: GSAP paragraph [V9]. Section 4: row 11 [V9]. Section 7: licence row [V8]. Section 8: licence notices [V9]. Section 10: two bullets [V9, V7]. Section 11: S10, S20, S51 rows. A pointer comment was added under the first comment line.

### Still unverified after this pass (U)

- GSAP: the primary licence page (bot check); the text was read only in secondary copies. Re-read gsap.com by hand before launch.
- Jitter: Pro, Max and Ultra prices (rendered by JavaScript), the terms page body, whether a free Lottie JSON carries the watermark, per-template creator licences.
- 21st.dev: whether component code is visible without an API key; Tailwind, React and dependency data per item; the licence of the roughly 12,000 items we did not open.
- ReactBits Pro and Aceternity Pro source (gated, HTTP 401 or licence key): unread; the Pro "works back to React 18" and Tailwind 4 statements are vendor claims.
- Whether a vendor folder of ReactBits free components in a public repo counts as "redistributing the components themselves" under the Commons Clause (our reading says no; only the licensor can settle it), and the same question for Aceternity (conservative reading kept).
- The exact membership of the 95-component candidate set (not listed in this file); named members and the whole registry were checked instead.
- Real-device cost of every component (unchanged from section 10).
