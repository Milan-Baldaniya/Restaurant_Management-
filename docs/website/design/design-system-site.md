# Design system for the site (D4): mood, type, palette, space, navigation, motion, components

2026-12-05 · step D4 · decided by the agent under D-11, open to the owner's veto at G1 (24 h silence rule) · serves the pick C9 "Counter saaf" + Table 7's three calls (D-A18). Closes the three items [RESUME-HERE.md](../RESUME-HERE.md) still lists as not decided: fonts, palette, final nav.

**Inputs.** [design-site.md](../../../.agents/rules/design-site.md) (binding), [taste-rules.md](../strategy/taste-rules.md), [fonts-2026-12.md](../research/fonts-2026-12.md) (only facts its Verification table marks confirmed are used as facts), [storyboard-counter-saaf.md](storyboard-counter-saaf.md) and [concepts-round2.md](../strategy/concepts-round2.md) (the binding guardrails), [copy-spine.md](copy-spine.md) (APPROVED COPY: no line is changed here), [interaction-lessons.md](interaction-lessons.md), [film-direction-v2-emotion.md](../research/film-direction-v2-emotion.md) (Look B bible, Monk swatches), and in code `src/site/motion/settings.ts`, `src/site/cta/cta.module.css`, `src/lib/haptics.ts`, `src/app/(site)/site.css`.

**How the numbers were made.** "Computed" means two python scripts run on 2026-12-05: fontTools 4.62.1 advance widths of the Latin woff2 files next/font will serve (byte sizes match the fonts page: Imbue 43,216 B, Onest 33,760 B) and the WCAG 2.x relative-luminance formula (reproduced in section 3). Advance widths ignore kerning, so a computed line is an upper bound by about 1 to 2 percent. The method reproduces what Chrome 158 measured for the hero (2 lines at 48 px, confirmed on the fonts page) and for the lead (4 lines at 17 px, in `measure.json`, not in the fact-check). The scripts live in the session scratchpad and are not committed. Nothing here was rendered or seen on a phone; what that leaves open is listed under UNVERIFIED. Every decision has an ID (D4.n) and the ledger in section 9 repeats them.

## The system in six lines

| Area | The decision |
|---|---|
| Mood | clear, tactile, warm; the restaurant counter that clears |
| Type | Imbue 300 for display (opsz pinned at 100) + Onest 400 / 500 / 600 / 800; nine roles, fluid 360 to 1440 px, display 48 to 120 px; preload only Imbue |
| Palette | the CTA's neutrals kept; sand, cool and bluegrey added; orange only as a fill (with an ink ring when it carries a state); saffron only from the turn; light only for launch |
| Space | 4 px base, radii 8 / 14 / 20 / 26, flat elevation (no shadow blur), 4 / 8 / 12 columns at 360 / 768 / 1280, body line at most 31 em |
| Navigation | the order tracker (Scan, Order, Kitchen, Serve, Bill): bottom dock below 768 px, top bar from 768 px, from S4 on; the persistent CTA lives in the top bar; the skip link shows on focus |
| Motion | two easings (settle, leave), ladder 120 / 200 / 320 / 480 ms, jelly in five listed places only, one mover at a time, story act at most 8.5 viewports, Halka mode is the designed static tier |

## 1. Mood, metaphor, material, exclusions

- **D4.1 Mood: clear, tactile, warm.** Clear = the counter clears and every screen reads at a glance; tactile = paper, ink and brushed steel in the plates, jelly only on the few things that may be touched; warm = cream paper and a lamp that turns saffron when the product works. Reason: the G0 loves (cinematic and tactile, premium restraint) and the feeling the pick promises, "weight, then release" ([taste-rules.md](../strategy/taste-rules.md), C9 in [concepts-round2.md](../strategy/concepts-round2.md)).
- **D4.2 The one world metaphor: the restaurant counter.** The page is the counter the film clears. UI surfaces are paper cards and slips, strokes are ink, the one light is the lamp, and it comes on (saffron) only after the turn. Reason: it is also the story's device, so it passes the swap test: no competitor's logo fits a counter with our worn menu card, slips and bell.
- **D4.3 Material language (UI).** Flat paper (`paper`), quiet sand cards, 2 px ink strokes on every control, 1 px `line` hairlines for separation, soft radii (14 / 20 / 26), inline SVG icons at a 2 px ink stroke. No blur, no glass, no gradient, no shadow blur. Tactility is carried by the stills (paper fibre, brushed steel) and by jelly, not by UI decoration. Reason: the owner's loves live in the picture; a UI that also performs texture competes with it (slop tell 9, "everything floats at once").
- **D4.4 Three exclusions.** (1) No glow: no gradient, glass, blur, neon or ambient orb (slop tell 1). (2) No borrowed look: no nostalgia props (chalkboard, ledger, khata, KOT or receipt strips, gold, tilak, cutlery icons, mascots), none of the families of the two stacks the fonts page rejects, nothing from Material 3. (3) No loud type: no uppercase tracked labels, no Imbue 800 to 900 (fat-face poster), no emoji, no icon-in-circle triple cards.

## 2. Type

### 2.1 Families and weights

**D4.5 Imbue for display, Onest for everything else, no third family.** The fonts page's pick #1, kept. The facts that decide are the confirmed ones: both are SIL OFL 1.1 with no Reserved Font Name (self-hosting and commercial use allowed); Imbue has opsz 10-100 and wght 100-900, Onest wght 100-900, neither has an italic; a Latin-only page fetches 76,976 B (43,216 + 33,760) against the 150 KB ideal and 200 KB cap; both are in Next 15.5.29's font list with fallback metrics. "Nearest to Savor" stays the page's own judgement (UNVERIFIED side by side). None of the families of the two rejected stacks is used.

Computed here from the same woff2 files:
- x-heights are Imbue 0.523 em (sxHeight 1046 of 2000) and Onest 0.527 em (confirmed on the fonts page), so an Imbue headline and an Onest chip sit on one line with no size trim.
- Imbue's default instance is wght 100 and opsz 10, so every Imbue rule sets both axes.
- Neither face contains U+2192 (arrow) or U+2713 (check mark): arrows and checks are SVG, never glyphs.
- Onest has `tnum` and `pnum`; Imbue has no `lnum`, `onum` or `tnum`. Numerals that must align (tally, tracker, stepper) are set in Onest.

**D4.6 Weights in use.** Imbue 300 for display, chapter and headline. Imbue 600 on exactly one phrase: "Ab yeh hai" in the S3 headline, against "Pehle yeh tha." in 300, the Pehle -> Ab dial in one line (computed 262 px at 36 px, one line at 360). Onest 400 (body, small), 500 (lead), 600 (button, chip, labels), 800 (titles). Never Imbue 800-900, never italics, never faux bold (`font-synthesis: none`), no Onest 300 (thin at 14 px). Reason: the fat-face side is the Hungry Tiger look the owner hates, and neither face has an italic.

### 2.2 The scale (D4.7, D4.8)

Fluid between a 360 px and a 1440 px viewport, linear, clamped at both ends; sizes in px at four widths (computed from the clamp).

| Role | Face and weight | 360 | 768 | 1280 | 1440 | Line-height | Tracking and word-spacing | Used for |
|---|---|---|---|---|---|---|---|---|
| display | Imbue 300, opsz 100 | 48 | 75.2 | 109.3 | 120 | 0.96 | 0 / +0.06em | the h1 only |
| chapter | Imbue 300, opsz 100 | 44 | 63.6 | 88.3 | 96 | 1.0 | 0 / +0.06em | "Scan." to "Bill." in S4 |
| headline | Imbue 300 (one phrase 600) | 36 | 49.6 | 66.7 | 72 | 1.04 | 0 / +0.06em | h2 of S2, S3, S4 lead, S5, S6 |
| title | Onest 800 | 26 | 31.3 | 37.9 | 40 | 1.12 | -0.02em / 0 | h3 (the two problem titles), tally numerals |
| lead | Onest 500 | 17 | 18.9 | 21.3 | 22 | 1.45 | 0 | hero line, the S4 chapter sentence, the "Ab" line of a card |
| body | Onest 400 | 16 | 16.8 | 17.7 | 18 | 1.55 | 0 | problem lines, S5 facts, the "Pehle" line |
| small | Onest 400 (labels 600) | 14 | 14.4 | 14.9 | 15 | 1.45 | 0 | caption, notice, errors, card labels |
| button | Onest 600 | 18 | 18.8 | 19.7 | 20 | 1.25 | 0 | the large CTA buttons (small buttons stay 16, as built) |
| chip | Onest 600 | 14 | 14.4 | 14.9 | 15 | 1.2 | 0 | Free / Pro chips, tracker labels |

```css
/* the token sheet for the type scale (a spec: B2 writes it to src/site/tokens.css) */
:root {
  --fs-display:  clamp(3rem, 1.5rem + 6.6667vw, 7.5rem);
  --fs-chapter:  clamp(2.75rem, 1.6667rem + 4.8148vw, 6rem);
  --fs-headline: clamp(2.25rem, 1.5rem + 3.3333vw, 4.5rem);
  --fs-title:    clamp(1.625rem, 1.3333rem + 1.2963vw, 2.5rem);
  --fs-lead:     clamp(1.0625rem, 0.9583rem + 0.463vw, 1.375rem);
  --fs-body:     clamp(1rem, 0.9583rem + 0.1852vw, 1.125rem);
  --fs-small:    clamp(0.875rem, 0.8542rem + 0.0926vw, 0.9375rem);
  --fs-button:   clamp(1.125rem, 1.0833rem + 0.1852vw, 1.25rem);
  --fs-chip:     clamp(0.875rem, 0.8542rem + 0.0926vw, 0.9375rem);
  --display-wght: 300;  /* the one switch G2 may flip: 400 */
  --display-opsz: 100;  /* ... together with 60 */
}
.display, .chapter, .headline {
  font-family: var(--font-display), serif; font-weight: var(--display-wght);
  font-optical-sizing: none; font-variation-settings: 'opsz' var(--display-opsz);
  letter-spacing: 0; word-spacing: 0.06em;
}
```

- **D4.7 Nine roles, one fluid scale.** Reason: the approved headlines are 3 to 8 words and need only two voices (Imbue for what is said, Onest for what is done). The display minimum of 48 px gives the h1 two lines at 360 (computed 300 of 328 px; Chrome 158 measured two lines too). The display maximum is 120 px, exactly 2.5x its minimum: a guard so a 200 % text-size setting still doubles the smallest size (a rule of thumb, not a WCAG test). The fonts page's 136 px, three-line hero at 1280 is not taken: two lines at 109 px are calmer and leave the plate visible. Imbue is never set under 36 px in this scale (the fonts page: never under about 28 px; 24 and 20 px crunch).
- **D4.8 Line-height and tracking.** Display 0.96, chapter 1.0, headline 1.04 for condensed Didone lines; Onest 1.45 to 1.55 for reading. Imbue tracking 0 with word-spacing +0.06em (the fonts page: -0.01em closed up "dekh lenge"); Onest titles -0.02em; nothing else is tracked and nothing is uppercase.

### 2.3 How Hinglish Latin sets (D4.9)

- `lang="hi-Latn"` stays on `<html>` (`src/app/(site)/layout.tsx`). Product nouns that people already say in English (QR, WhatsApp, UPI, Free, Pro) are not marked separately.
- `text-wrap: balance` on h1 to h3 and the chapter words, `text-wrap: pretty` on paragraphs. Computed: at 360 the greedy break of "Table 7 ka ek order, QR se bill tak" leaves "tak" alone on line two; the balanced split is "Table 7 ka ek / order, QR se bill tak" (widest line 194 px). The balanced splits quoted here are my minimal-widest-line splits, not Chrome's algorithm.
- `hyphens: manual`: no engine hyphenates Hinglish words correctly. `white-space: nowrap` on button labels and the tracker labels. One non-breaking space is added in "Table 7" wherever it occurs (typography, not a copy change).
- Emphasis by weight or size only (never italics, never colour alone); numerals that align are Onest with `font-variant-numeric: tabular-nums`. The numeral "7" inside Imbue headlines uses Imbue's own digit style, which has not been looked at (UNVERIFIED; check it at the S2 spike).
- The approved copy has no price. If a rupee sign is ever needed: Onest has none (confirmed), Imbue has it (confirmed on the fonts page) but it is not in the latin file measured here, so it would be set in Imbue and fetched with its latin-ext file on demand.
- Devanagari and Gujarati are not set yet. When they arrive, mark those spans `lang="hi-Deva"` / `lang="gu-Gujr"` and select with `:lang(hi-Deva)`, never `:lang(hi)`: by the prefix rule of `:lang()` (Selectors 4) `:lang(hi)` also matches the site's own `hi-Latn` and would apply the Indic line-height to every Latin line (UNVERIFIED in a browser). The Indic plan stays as written in the fonts page (Noto Sans Devanagari alone is 120,056 B, which breaks the 150 KB ideal beside Latin).

### 2.4 Loading plan (D4.10, D4.11)

```ts
// src/site/fonts.ts (a proposal for B2; nothing is written to src/ by this step)
import { Imbue, Onest } from 'next/font/google';
// preloaded: the h1 is the LCP and it is set in Imbue
export const display = Imbue({ subsets: ['latin'], axes: ['opsz'], display: 'swap', variable: '--font-display' });
// first use, no hint
export const sans = Onest({ subsets: ['latin'], display: 'swap', variable: '--font-sans', preload: false });
// applied only in src/app/(site)/layout.tsx: <html lang="hi-Latn" className={`${display.variable} ${sans.variable}`}>
// css: html { font-synthesis: none; font-family: var(--font-sans), system-ui, sans-serif }
```

- **D4.10 Loading.** `subsets: ['latin']` only (Latin Hinglish; the Indic entries come with Hindi). Preload only Imbue (43.2 KB): next/font preloads just the listed subsets and `preload: false` drops the hint (confirmed). Onest (33.8 KB) loads on first use. `display: 'swap'` on both: each has a size-adjusted generated fallback (confirmed), so the swap should not shift layout (CLS unmeasured, UNVERIFIED). Self-hosted from our domain, no request to Google from the browser (confirmed). Imbue keeps the `opsz` axis because the look was judged at opsz 100; next/font cannot pin an axis, so the pin is CSS. The Q-pass levers, both kept out of v1 on purpose (D-07): `display: 'optional'` for Imbue if the throttled profile shows a visible swap, and the wght-only Imbue file (27,604 B, opsz fixed at its default of 10: sturdier hairlines, a modest look change) to save 15.6 KB.
- **D4.11 The hairline switch.** If G2 on the S24 or a low-end Android shows hairline shimmer at wght 300, the one-line change is `--display-wght: 400; --display-opsz: 60` (the fonts page's own fallback). Computed: with that setting the h1 stays at two lines at 360 (widest 322 of 328 px, tight) and the three long headlines stay at two lines (greedy widest 325 px for the S6 line, balanced widest 209, 204 and 234 px). Reason: the doubt is about phones nobody has looked at yet, so the answer is a token, not a redesign.

### 2.5 The approved headlines at 360 px (D4.12, computed)

Content width is 328 px (16 px gutters). Width = sum of advance widths x size + word-spacing; kerning ignored.

| Approved line | Role and size at 360 | One line would be | Lines | Widest line |
|---|---|---|---|---|
| Restaurant ke liye QR menu aur order system | display 48 | 589 px | 2: "Restaurant ke liye QR / menu aur order system" | 300 px (91 % of 328) |
| Roz ki wahi dikkatein | headline 36 | 214 px | 1 | 214 px |
| Pehle yeh tha. Ab yeh hai | headline 36 | 247 px (262 with "Ab yeh hai" at 600) | 1 | 262 px |
| Table 7 ka ek order, QR se bill tak | headline 36 | 333 px | 2, balanced | 194 px |
| Dine-in restaurants ke liye bana hai | headline 36 | 354 px | 2, balanced | 190 px |
| Ek message bhejiye. Baaki hum dekh lenge | headline 36 | 417 px | 2, balanced | 218 px |
| Menu card purana, rate naya / Order likhna, parchi, aur rush | title 26 | wider than 328 | 2 each | inside 328 |
| Scan. / Order. / Kitchen. / Serve. / Bill. | chapter 44 | "Kitchen." is the widest: 94 px (102 px in the G2 fallback) | 1 | fits |

- At 768 (headline 49.6 px, measure 704 px) all five headlines are one line (459, 487 and 574 px for the three long ones); display at 75.2 px is two lines, widest 648 px (92 %).
- At 1440 (headline 72 px) the S6 line is 833 px and wraps in an 8-column measure (792 px); display at 120 px is two lines with a widest line of 750 px, which is 95 % of 8 columns and 84 % of 9 columns: **the h1 gets 9 of 12 columns from 1280 up.**
- At 320 px (the WCAG reflow width, 288 px of content) the h1 is three lines (279, 205, 86 px): taller, not broken.
- Hero stack at 360 x 640, computed: top bar 52 + 16 + h1 92 + 16 + lead 99 (4 lines at 17 px) + 24 + the stacked CTA pair 124 = 423 px; the Halka switch (section 6) ends at 479 px. Both inside 640, so the approved buttons are on the first screen.
- **D4.12 Result:** every approved headline fits in two lines or fewer at 360 with 8 % or more to spare, none needs a smaller size, and no copy line is touched.
- **D4.13 Later scripts:** see the `:lang()` rule in 2.3.

## 3. Palette

### 3.1 Tokens (D4.14 to D4.20)

The neutrals already in `cta.module.css` are kept as they are; three surfaces and one saffron alias are added. The CTA's own copies of these values become references to the root tokens in B2.

| Token | Hex | Role | Note |
|---|---|---|---|
| `--paper` | #fffdf9 | page background (S1, S3 to S6), the secondary button, the dialog, the caption pill | built |
| `--ink` | #1c2326 | text, 2 px strokes, focus ring, tracker fill | built |
| `--muted` | #5d676b | small text, the "Pehle" line, caption | built; never under 14 px |
| `--line` | #e0d9cd | 1 px hairlines, the tracker's unfilled track | built; decoration only (1.38:1 on paper) |
| `--danger` | #b42318 | error lines, invalid borders | built |
| `--orange` | #f7761a | the CTA fill, always | built; a fill |
| `--saffron` | #f7761a | "the product is working": the Pro chip, the tracker's current node, the stepper's current block | new name for the same hex so a grep can police it (D4.17) |
| `--orange-large` | #de6a17 | orange as text, 24 px or larger, on paper only | from design-site.md; no use planned |
| `--orange-text` | #c24a00 | orange as normal text, on paper only | from design-site.md; no use planned |
| `--sand` | #f6efe3 | the "Ab" half of a card, quiet surfaces | new |
| `--cool` | #f1f3f1 | the S2 section background, the "Pehle" half of a card | new: a half step cooler than paper (RGB 14 / 10 / 8 lower) |
| `--bluegrey` | #4f6572 | the "Pehle" label word and the S2 hairlines | new; the page's one cool text colour |
| `--teal` | #1f6b66 | costume swatch (the waiter's shirt) | stills only, never UI |
| `--navy` | #1d2f4a | costume swatch (the cook's cap) | stills only, never UI |
| Monk 5 / 6 / 7 | #D7BD96 / #A07E56 / #825C43 | skin references: cook / guest / owner and waiter | stills QA only |
| `--scrim` | rgb(28 35 38 / 0.55) | the dialog backdrop | built |

### 3.2 Contrast, computed

```python
def lum(h):  # WCAG 2.x relative luminance of '#rrggbb'
    c = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
ratio = lambda a, b: (max(lum(a), lum(b)) + 0.05) / (min(lum(a), lum(b)) + 0.05)
```

| Foreground | Background | Ratio | Needs | Result | Used for |
|---|---|---|---|---|---|
| ink #1c2326 | paper #fffdf9 | 15.69:1 | 4.5:1 | pass | body, headlines, button text, focus ring |
| ink #1c2326 | orange #f7761a | 5.74:1 | 4.5:1 | pass | CTA primary label, Pro chip label |
| muted #5d676b | paper #fffdf9 | 5.71:1 | 4.5:1 | pass | small text, notice, the Pehle line on paper, caption |
| muted #5d676b | cool #f1f3f1 | 5.20:1 | 4.5:1 | pass | the Pehle half of a card |
| muted #5d676b | sand #f6efe3 | 5.08:1 | 4.5:1 | pass | a muted line on an Ab half |
| ink #1c2326 | sand #f6efe3 | 13.94:1 | 4.5:1 | pass | the Ab half of a card |
| ink #1c2326 | cool #f1f3f1 | 14.29:1 | 4.5:1 | pass | text on the S2 tint |
| danger #b42318 | paper #fffdf9 | 6.47:1 | 4.5:1 | pass | error line, invalid border |
| danger #b42318 | sand #f6efe3 | 5.75:1 | 4.5:1 | pass | an error line if it ever sits on a card |
| orange-large #de6a17 | paper #fffdf9 | 3.34:1 | 3.0:1 | pass | orange as large text only (24 px, or 18.66 px bold) |
| orange-text #c24a00 | paper #fffdf9 | 4.84:1 | 4.5:1 | pass | orange as normal text (not used) |
| orange-text #c24a00 | sand #f6efe3 | 4.30:1 | 4.5:1 | **FAIL** | the same on a card: never |
| orange #f7761a | paper #fffdf9 | 2.73:1 | 3.0:1 | **FAIL** | an orange fill against paper (non-text bar is 3:1) |
| orange #f7761a | sand #f6efe3 | 2.43:1 | 3.0:1 | **FAIL** | an orange fill against a card |
| ink #1c2326 | line #e0d9cd | 11.36:1 | 3.0:1 | pass | the ink fill over the track colour |
| line #e0d9cd | paper #fffdf9 | 1.38:1 | 3.0:1 | **FAIL** | the hairline: decoration only, never the only boundary |
| paper #fffdf9 | ink #1c2326 | 15.69:1 | 4.5:1 | pass | the skip link (paper text on an ink pill) |
| bluegrey #4f6572 | paper #fffdf9 | 6.01:1 | 4.5:1 | pass | the Pehle label on paper |
| bluegrey #4f6572 | cool #f1f3f1 | 5.48:1 | 4.5:1 | pass | the Pehle label and S2 hairlines on the tint |
| paper #fffdf9 | teal #1f6b66 | 6.16:1 | 4.5:1 | pass | costume reference |
| paper #fffdf9 | navy #1d2f4a | 13.27:1 | 4.5:1 | pass | costume reference |
| teal #1f6b66 | paper #fffdf9 | 6.16:1 | 3.0:1 | pass | costume reference |
| navy #1d2f4a | paper #fffdf9 | 13.27:1 | 3.0:1 | pass | costume reference |
| ink #1c2326 | Monk 5 #d7bd96 | 8.81:1 | 4.5:1 | pass | reference: never placed over a face |
| ink #1c2326 | Monk 6 #a07e56 | 4.26:1 | 4.5:1 | **FAIL** | reference: never place text over a face |
| ink #1c2326 | Monk 7 #825c43 | 2.70:1 | 4.5:1 | **FAIL** | reference: never place text over a face |
| paper #fffdf9 | Monk 7 #825c43 | 5.80:1 | 4.5:1 | pass | reference |
| Monk 5 #d7bd96 | paper #fffdf9 | 1.78:1 | 3.0:1 | **FAIL** | a Monk 5 face would dissolve into a paper page |
| Monk 6 #a07e56 | paper #fffdf9 | 3.68:1 | 3.0:1 | pass | reference |
| Monk 7 #825c43 | paper #fffdf9 | 5.80:1 | 3.0:1 | pass | reference |

Skin luma (Rec. 709, 0 to 255, computed): Monk 5 191.7, Monk 6 130.3, Monk 7 98.3; paper 253.1, sand 239.6, cool 242.4.

### 3.3 Rules (what the table decides)

- **D4.14 The token set** is the table above: the built neutrals are not touched, only added to. Reason: they were checked and approved on the owner's phone (the CTA lab), and every pair the site uses passes except the ones the rules below fence off.
- **D4.15 Orange is a fill, with a corrected number.** Dark ink on `--orange` is **5.74:1** with the ink in `cta.module.css`, not 6.4:1 as `design-site.md`, `interaction-lessons.md` and the CTA's comment say; still AA for normal text. The 6.4 figure was not reproduced with that ink; the danger red on paper is 6.47:1, a likely mix-up (UNVERIFIED as the cause). Orange against paper is 2.73:1 and against sand 2.43:1, below the 3:1 bar for non-text, so **every orange shape that carries a state** (the tracker's current node, the Pro chip, the stepper's current block, the checked consent box) **has a 2 px ink ring** (ink on paper 15.69:1, on sand 13.94:1); the CTA button itself is identified by its label at 5.74:1.
- **D4.16 Orange is never text.** If a case ever appears: `--orange-large` at 24 px or more on paper only (3.34:1), `--orange-text` on paper only (4.84:1); on sand it fails (4.30:1), so never there. axe skips single-character text, so numerals (tally, tracker nodes) are checked by hand.
- **D4.17 The saffron rule.** `--saffron` and `--orange` are one hex under two names. `--orange` is the CTA's fill and is always allowed (brand chrome, approved with the CTA lab, D-22). `--saffron` may be referenced only by components that exist from the turn on: the Pro chip, the tracker, the stepper, the tent-glow layer. A unit test greps `src/site` for `var(--saffron)` outside those. Before the turn the only orange fill on screen is the CTA: the stacked WhatsApp button is 328 x 56 px, 8.0 % of a 360 x 640 viewport; the persistent top-bar button is 224 x 44, 4.3 % (computed from sizes, not pixels).
- **D4.18 Colour is the arc, also on the page.** S1 `--paper` (warm neutral), S2 `--cool` (a half step cooler), S3 to S6 `--paper` again with saffron arriving. Where a sticky stage sits behind the text, its background crossfades cool to paper in 480 ms with `settle` at the turn (T-3); with static motion it is a hard edge.
- **D4.19 The cool counter.** The film keeps a cool counter on 8 to 10 % of its pixels (blue-grey shadow side, steel, teal shirt, navy cap; R6 fix 1). On the page the cool counter is `--cool` (S2) and `--bluegrey` (labels and hairlines). `--teal` and `--navy` are costume swatches for the stills so no chrome colour clashes with them; they are not used in UI.
- **D4.20 Skin.** Faces live only inside plates: no cut-out face on paper (Monk 5 against paper is 1.78:1) and no text over a face (ink over Monk 7 is 2.70:1, over Monk 6 4.26:1): the AI caption sits on a solid paper pill. Face luma may not change between before and after by more than 3 % of that face's own luma (R6's "about 3 %", read per face): the owner and waiter (Monk 7, luma 98.3) +-2.9, the guest (Monk 6, 130.3) +-3.9, the cook (Monk 5, 191.7) +-5.8. Temperature moves on the set only.
- **D4.21 Colour never carries meaning alone (WCAG 1.4.1).**

| State | The colour part | The non-colour twin in the DOM |
|---|---|---|
| Free vs Pro | Pro is saffron, Free is paper | the words "Free" and "Pro" in the chip; both chips have the same ring |
| Pehle vs Ab | cool half and sand half | the labels "Pehle" and "Ab", the seam arrow, and the order (Pehle first) |
| Tracker: todo, current, done | outline, saffron node, ink node | a numeral, a numeral with an underlined label, a check icon; `aria-current="step"` on the current |
| Stepper block: todo, current, done | the same three fills | numeral, ringed numeral in 800, check icon |
| Error | danger red | the words of the error line, `aria-invalid`, a 2 px border (as built) |
| Before and after the turn | cool then paper, saffron | the headings and the chips; the arc is mood, nothing depends on seeing it |
| Focus | an ink ring | the ring's shape (3 px outline plus a paper halo), not its colour |
| Disabled | opacity 0.7 | `disabled`, cursor `progress`, the label unchanged |
| Counter objects leaving | position | a DOM caption per object and its Free or Pro chip (storyboard) |
| The tally | ink numerals | the numerals are the tally |

- **D4.22 Focus ring.** `outline: 3px solid var(--ink); outline-offset: 3px; box-shadow: 0 0 0 3px var(--paper)`. The paper halo fills the offset gap so the ring is ink on paper (15.69:1, bar 3:1) even over a plate or an orange button. An outline, not a shadow, because forced-colors mode drops shadows but keeps outlines.

### 3.4 Dark mode (D4.23)

**The site is light-only for launch.** Reasons: (1) colour is the arc, and the plates are lit and graded for a warm paper world, so a dark page would invert the one thing the story says with colour; (2) every contrast pair above, every plate edge and the caption pill would need a second round of checks; (3) the owner's taste board contains no dark reference. Declare `color-scheme: light` on `:root` and in a meta tag (Next's `viewport` export, `colorScheme: 'light'`) so native controls, scrollbars and the dialog stay light under an OS dark setting. The unused `public/brand/restonu-logo-dark.png` stays unused. Revisit after G3 if the owner asks.

## 4. Space, radius, elevation, grid

- **D4.24 Space scale (px):** 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96, 128 as `--s-1` to `--s-12`. Reason: a 4 px base; 12 (CTA gap) and 20 (CTA padding) already exist. Section padding is fluid: `clamp(4rem, 3.3333rem + 2.963vw, 6rem)` (64 px at 360, 96 px at 1440).
- **D4.25 Radii:** 8 (the checkbox), 14 (small button, input, alert, chip), 20 (large button), 26 (card, dialog, a framed plate), 50 % (tracker nodes). These are the CTA's own 20 / 26 / 14 plus the 8 it already uses; plates are full-bleed with no radius on phones and framed at 26 from 768. A chip at 28 px high with radius 14 is a pill.
- **D4.26 Elevation is separation, not shadow.** e0 flat (cards: a fill, no border); e1 the bars (solid paper with a 1 px `--line` edge on the plate side, no blur); e2 the dialog (a 1 px `--line` ring plus the 0.55 scrim, as built). Reason: a glow is slop tell 1, and a soft drop shadow adds nothing that a fill and a 1 px edge do not. z-order: bars 30, skip link 40, the dialog is in the top layer.
- **D4.27 Grid and gutters (computed):**

| Viewport | Columns | Margin | Gutter | Content | One column | Spans |
|---|---|---|---|---|---|---|
| 360 | 4 | 16 | 16 | 328 | 70 | h1 full width |
| 768 | 8 | 32 | 24 | 704 | 67 | 8 cols = 704 |
| 1280 | 12 | 40 | 24 | 1200 | 78 | 8 cols = 792, 9 cols = 894 (the h1) |

  Content never exceeds 1200 px; above 1280 the margins grow.
- **D4.28 Line length.** Body text max `31em` (Onest 400 averages 0.469 em per character over the approved sentences, so 31 em is about 66 characters: 558 px at 18 px). Lead `26em` (0.474 em per character, about 55 characters). Caption `22em`. Headlines are limited by their grid span and `text-wrap: balance`, not by a measure. At 360 body at 16 px gets about 44 characters per line (328 px).
- **D4.29 Targets.** 44 x 44 px minimum for everything operable, 56 px for the large CTA, 8 px or more between neighbours (the CTA's gap is 12). Tracker cells are 65.6 x 56 px at 360.

## 5. Navigation: the order tracker

The five stops are the approved chapter words (Scan, Order, Kitchen, Serve, Bill). The nav is an order tracker, not a menu: it shows where one order is on its way, and it fills as the visitor scrolls through S4.

| Viewport | Top bar | Dock |
|---|---|---|
| below 768 | fixed top, 52 px: logo (28 px high, 79 px wide) + the persistent CTA, primary only (224 px): 79 + 12 + 224 = 315 of 328 px | fixed bottom, 56 px plus `env(safe-area-inset-bottom)`: the tracker, five cells of 65.6 px |
| 768 to 1023 | fixed top, 64 px: logo, tracker (five cells of 68 px, node over label), primary CTA: 675 of 704 px | none |
| 1024 to 1279 | fixed top, 72 px: logo (32 px high, 91 px wide), tracker (five cells of 104 px, node and label inline), primary CTA: 883 of 944 px | none |
| 1280 and up | the same 72 px bar with both small buttons (400 px + 12 px gap): 1071 of 1200 px | none |

- **D4.30 Placement.** Phones: a thumb dock at the bottom for the tracker and a slim top bar for the logo and the CTA. Desktop and tablet: one top bar, the tracker centred between the logo and the CTA. Reason: the tracker is the one thing a thumb should reach; on wide screens a top bar keeps it clear of the plate. The bars take 8.1 % (top, 52 of 640) and 8.8 % (dock, 56 of 640) of a 360 x 640 screen: both inside the 10 % edge margin that R6 already asks every plate to keep, so no extra safe zone is needed.
- **D4.31 It exists from S4 on.** The tracker is hidden (`inert`, `visibility: hidden`, space reserved on wide screens, the dock translated off) until the S4 heading reaches 80 % of the viewport, and stays through S5 and S6; scrolling back above S4 hides it again. Reason: before S4 nothing is filled, an empty tracker would cost 8.8 % of a phone plate, and saffron may only appear after the turn.
- **D4.32 How the fill is driven.** Two layers, so the meaning never depends on a CSS feature:
  1. States by IntersectionObserver (always). Each chapter wrapper is observed with `rootMargin: '-40% 0px -55% 0px'` (a 5 % band at 40 to 45 % of the viewport); the chapter in the band is current (`aria-current="step"`), earlier ones `data-state="done"`, later ones `todo`; debounced 120 ms.
  2. The track fill is a scroll-driven animation where supported, and discrete steps where not:

```css
.fill { transform-origin: 0 50%; transform: scaleX(var(--p, 0)); transition: transform var(--t-state) var(--ease-settle); } /* IO path: --p is 0, .25, .5, .75 or 1 */
@supports (animation-timeline: scroll()) {
  html[data-motion='full'] .fill {
    transition: none;
    animation: fill linear both;
    animation-timeline: scroll(root block);
    animation-range: var(--s4-start, 0px) var(--s4-end, 100%);
  }
}
@keyframes fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
```

  A ResizeObserver on the S4 section writes `--s4-start` (its document offset in px) and `--s4-end` (offset + height - window height) on `<html>`, so the fill runs 0 to 1 exactly while S4 covers the screen (Scan at 0, Bill at 1, the five node centres at 0, .25, .5, .75, 1). The fill is a transform, so it stays on the compositor. Reduced motion and Halka mode use the discrete path. Support for scroll-driven animations outside Chromium is not verified here (UNVERIFIED), which is why the states are never CSS-timeline-only; the header of `src/lib/haptics.ts` puts Chromium browsers on Android at about 95 % of Indian phones.
- **D4.33 The `tick` per chapter, with its twin.** When the current chapter becomes a later one, `fire('tick')` runs once (10 ms, `src/lib/haptics.ts`), forward only, once per chapter per page load, never during an anchor jump. The visual twin is the node: the new one fills saffron with an ink ring and its label gets a 2 px underline; the old one shows a check icon; the track steps or fills. Chrome ignores vibration before the first user activation, and `haptics.ts` encodes that (`hasBeenActive` waits for a `pointerup` or `navigator.userActivation`), so a visitor who only scrolls most likely gets the twin and no vibration, by design (UNVERIFIED); pulses under about 20 ms are mostly the twin anyway (lesson 17).
- **D4.34 The skip link.** "Story chhodo, seedha baat karo" is the first element in the DOM, hidden until `:focus-visible`, then an ink pill with paper text, 44 px high, top-left, above the bars; it jumps to the S6 section (`#cta`, `tabindex="-1"` so focus lands there). Reason: the persistent top-bar CTA is the visible "seedha baat karo" for everyone; the link is the keyboard and screen-reader shortcut, and a second visible copy would repeat the same words.
- **D4.35 The persistent CTA is the real `CtaButtons`.** In the top bar at `size="small"`. B2 adds one prop, `compact`, which renders only the primary (WhatsApp, or the call-back button when there is no number, using the same `whatsappHref` check) below 1280 px; from 1280 both small buttons show. It slides in (320 ms `settle`) when the hero's own pair has left the screen and out (200 ms `leave`) while the hero pair or the S6 pair is 10 % or more visible (IntersectionObserver, threshold 0.1), with `inert` while hidden. It keeps the jelly press and hover, no arrive. The bar instance needs its own test ids (the page's pair already uses `cta-whatsapp` and `cta-callback`).
- **D4.36 Focus order and ARIA.** DOM order is focus order: skip link, the top-bar CTA (skipped while `inert`), the tracker's five links (skipped while `inert`), then `main` in the order of S1 to S6 (h1, the hero pair, the Halka switch, ...), then the footer. Landmarks: `header` (banner) holding the logo, the CTA and the tracker; `nav` with `aria-label` equal to the approved S4 lead, "Table 7 ka ek order, QR se bill tak"; one `main`; `footer`. The tracker is an `<ol>` of `<a href="#scan">` links; the current one has `aria-current="step"`; node numerals and check icons are `aria-hidden`; the link text is the accessible name. No live region: nothing is announced while scrolling. The logo is a plain image with `alt="Restonu"`, not a link, so there is one tab stop less. `html { scroll-padding-top: 80px; scroll-padding-bottom: 72px }` keeps a focused or jumped-to element out from under the bars (WCAG 2.2 focus not obscured).
- **D4.37 Reduced motion and no JavaScript.** Without JS the default CSS is the static tier: the tracker is a plain visible `<ol>` of five links, every node todo, no fill, nothing hidden, no tick. With `prefers-reduced-motion: reduce` (or Halka mode) the tracker uses the discrete states, the bars appear and disappear with a 200 ms opacity change only, and no haptic fires. Hidden start states exist only under `html.js` and `data-motion='full'`, with the 10 s reveal-anyway timeout the Jelly kit already has.

## 6. Motion language

### 6.1 Two easings and the duration ladder (D4.38, D4.39)

| Name | Value | Used for |
|---|---|---|
| `--ease-settle` | `cubic-bezier(0.22, 1, 0.36, 1)` | everything that arrives or changes state: the bars and dock sliding in, tracker steps and fill, tally numerals, the stepper, section tint crossfade, still crossfades, the dialog opening and closing, plain control presses |
| `--ease-leave` | `cubic-bezier(0.32, 0, 0.67, 0)` | everything that goes away: the five counter objects clearing, the bar CTA and the dock sliding out |

Reason: the page has two verbs, "arrive" and "leave", so two curves; they are the usual out-quint and in-cubic shapes, and the built `ease-out` of the CTA is the same family (B2 swaps the keyword for the token). A scroll-scrubbed push (at most 5 % scale on one plate layer) is linear because it has no duration, it follows the finger; the jelly springs are baked keyframes in `spring.ts`, not easings.

| Rung | ms | Used for |
|---|---|---|
| press | 120 | plain control press, the CTA dialog's small controls |
| state | 200 | tracker steps, the stepper, exits of counter objects, bars leaving, the dialog (built at 220; B2 sets 200) |
| appear | 320 | bars and dock arriving, tally numerals, caption and chip fades |
| arc | 480 | the section tint crossfade at the turn, still-to-still crossfades |
| jelly | 380 + 680 (arrive), 595 (hover), 850 (press) | from `src/site/motion/settings.ts`, not edited here |

### 6.2 The three jelly roles (D4.40)

Numbers are the owner's approved ones (D-18, defaults in `src/site/motion/settings.ts`); the derived values are computed. The wobbling body sits on its bottom edge (`transform-origin: 50% 100%`), the slot never moves, there is no ring and no cursor circle, and no hover lift (D-16).

| Role | Fires on | Amplitude | Wobbles per s | Decay per s | Seconds | Extras |
|---|---|---|---|---|---|---|
| press | a click or tap (a touch that becomes a scroll cancels it) | 0.14 | 4 | 4 | 0.85 | lab: -9.4 % at 57 ms, +6.8 % at 173 ms, still by about 810 ms |
| hover | a fine pointer arriving | 0.084 (0.14 x 0.6) | 4 | 4.6 (4 x 1.15) | 0.595 (0.85 x 0.7) | at most once per 350 ms, nothing on leave; lab: -5.6 % at 108 ms, still by about 610 ms |
| arrive | scrolled into view (IntersectionObserver, threshold 0.15, bottom margin -6 %), or on load with `arriveNow` | rise 28 px over 0.38 s, then 0.084 | 4 | 4 | 0.68 (0.85 x 0.8) | once; stagger 70 ms by index up to 5 (0 to 280 ms); shown anyway after 10 s; lab: opaque by about 500 ms, still by about 1.1 s |

### 6.3 Where jelly is allowed: the closed list (D4.41)

| # | Where | Roles | Haptic on click |
|---|---|---|---|
| J1 | the hero CTA pair (S1) | arrive on load (`arriveNow`, 0 and 70 ms), hover, press | `tap` (as built) |
| J2 | the closing CTA pair (S6) | arrive on scroll, hover, press | `tap` |
| J3 | the persistent top-bar CTA | hover, press (it slides in with `settle`, no arrive) | `tap` |
| J4 | the five Pehle -> Ab cards (S3) | arrive on scroll (index 0 to 4 = 0 to 280 ms of stagger), hover, press | `tick` |
| J5 | the blank tent card layer in the plate, at T-2 | arrive only, the one hero jelly (a picture layer, not a control: no hover, no press) | `heavy` |

Everything else is plain: chips, the tracker, the stepper, the tally, the caption, links, the skip link, the Halka switch, the dialog's controls (a 120 ms press), every counter object. The list is closed: a new jelly needs a new D-entry (D-15). Guardrail 3 of [concepts-round2.md](../strategy/concepts-round2.md) says "jelly only on the blank tent card and the CTA buttons"; this reads it as "no counter object ever jellies", and keeps the five cards because the owner's own D-15 names cards. Flagged for the owner at G1.

### 6.4 Plain slides for the clearing objects (D4.42)

Each counter object leaves with `translate: 0 -> 110% 0` (toward frame right, the direction the journey runs) and `opacity: 1 -> 0` over the last 60 %, 200 ms, `--ease-leave`; scrolling back reverses it in 200 ms with `settle`. No overshoot, no wobble, no scale. The row's DOM chip and caption are on screen before the object moves; Free objects (menu card, price scribble) go first, then Pro (slips, bell). In Halka mode the plate swaps to the next state still with a 200 ms opacity crossfade instead.

### 6.5 Scroll pacing (D4.43, D4.44)

1. **One mover at a time.** One scene event in flight (an object leaving, the tent card landing, a tally numeral, a tracker step). A second event starts at least 320 ms after the first started; a visitor who is faster gets the skipped events' end states with no animation ("skip, never stack"). An anchor jump (tracker link, skip link) applies end states directly.
2. **Holds.** After any event, at least half a viewport of scroll with nothing moving except a scrubbed push. The S4 chapters are 0.52 viewport each, so each is one event and one hold.
3. **Scrubbed pushes** are linear, 3 to 5 % scale at most (storyboard), one layer, `will-change` only while on screen, at most two composited layers animating at once.
4. **Native scroll only.** No wheel or touch listener that calls `preventDefault`, no scroll-snap, no smooth-scroll library, no scroll-jacking. The one programmatic scroll is the anchor jump: smooth when `data-motion='full'` and `prefers-reduced-motion: no-preference`, otherwise instant.
5. **Nothing loops and nothing auto-plays longer than 5 s.** A clip is scrubbed by scroll or plays once, muted, for 5 s or less with a visible pause; it never loops. The h1 never animates (it is the LCP and visible at first paint).
6. **State follows position.** Scrolling up reverses states instantly or with the 200 ms slide; jelly arrivals play once per page load.
7. **Page length.** Target at most 8.5 viewports for the story act (S1 to S6), hard fail at 9.0, measured as document height over window height at 360 x 640 and at 1280 x 800. Allocation, computed for 360 x 640: S1 1.0, S2 2.0, S3 1.7, S4 2.6, S5 + S6 1.0 = 8.3. S3 is 1.7 not the storyboard's 1: five cards of 174 to 199 px (920 px in all, computed from line counts at a 288 px measure) + 48 px of gaps + the 99 px headline block = 1,067 px; the extra 0.7 is taken from S4 (3.0 to 2.6), so the storyboard's 8 becomes 8.3. B3 measures the real number (UNVERIFIED until built).

### 6.6 The static tier, "Halka mode" (D4.45, D4.46)

One designed static tier serves three entrances: the visitor's switch, the OS setting `prefers-reduced-motion: reduce`, and no JavaScript. It is `html[data-motion='static']` (the value `src/lib/haptics.ts` and `wobble.ts` already read); the other value is `full`.

- **The switch.** A `role="switch"` button labelled "Halka mode (animation kam)" (the approved microcopy), 44 px high, in the hero block under the CTA pair (its bottom is at 479 px of a 640 px screen, so it is on the first screen), choice kept in `localStorage` under `rm:v1:motion` (`static` or `full`). The inline script that sets `data-motion` runs before first paint so the full tier never flashes. The OS setting sets `static` by default; a visitor may still choose `full`. It is one switch for motion and haptics: the static tier blocks vibration in `haptics.ts`, and the approved microcopy kit has one toggle. No sound exists in v1, so there is no "Awaaz chalu" control.
- **No feedback of its own** (lesson 11): its handler writes `data-motion` synchronously and the control does not wobble or dim differently; its state is derived from `<html>`, so it never claims what the system will not honour.

| Thing | Full tier | Halka mode (static) |
|---|---|---|
| Plates | one plate, objects slide off, 3 to 5 % pushes, tent card jelly | the static pair (counter full, counter cleared) and one still per beat, swapped with a 200 ms opacity crossfade, no transform |
| Counter objects | 200 ms slide | gone in the next still, with the DOM caption and chip beside it |
| Tally | numerals arrive one at a time, `tick` x 2 and `tap` | "1 - 2 - 3" printed at once, no fourth mark, no vibration |
| Tracker | steps and fill, `tick` | discrete states, no fill animation, no vibration |
| Cards, CTA | arrive, hover, press jelly | in place; a pressed control dims to opacity 0.7 (lesson 13); no wobble |
| Bars, dock, dialog | 320 / 200 ms slides | appear instantly (the dialog is instant, as built) |
| Smooth scroll, pushes | on | off |
| Persistent AI caption | on | on |

The reduced-motion path is this tier plus the opacity crossfades above (design-site: crossfades and opacity stay; pins, parallax and 3D stop). Device-capability auto-tiering (low RAM, save-data) is the Q pass, not now.

### 6.7 The haptic map (D4.47)

Every event fires one pattern from `HAPTIC_PATTERNS` in `src/lib/haptics.ts`, and each has a visual twin that works without it. Android only, only after the first tap, off in the static tier and by default under reduced motion (`haptics.ts`); two pulses are at least 60 ms apart and a `tick` at least 80 ms from the last.

| # | Event | Pattern (ms) | Visual twin |
|---|---|---|---|
| 1 | WhatsApp or Call-back pressed (hero, bar, S6) | `tap` [20] (as built) | the full press wobble |
| 2 | a Pehle -> Ab card pressed | `tick` [10] | the card's press wobble |
| 3 | the tracker reaches a later chapter | `tick` [10] | the node fills, the label is underlined, the old node shows a check |
| 4 | Table 7's calls 1 and 2 | `tick` [10] each | the numeral "1" then "2" appears |
| 5 | Table 7's call 3 | `tap` [20] | the numeral "3" appears (a slightly firmer last call) |
| 6 | the blank tent card lands (T-2) | `heavy` [50], the one rare snap | the jelly settle of the card and the saffron glow arriving |
| 7 | the call-back form sent or rejected | `success` [20, 50, 30] / `error` [50, 40, 50] (as built) | the dialog's own success text or error line |

Never a haptic: counter objects leaving (the slide is the cue and the pulse would be a ninth beat), the Halka switch, the stepper advancing, sections arriving, scrolling itself. The fourth call never comes and nothing fires: the silence is the beat. Haptics inside WhatsApp's in-app browser are UNVERIFIED (R6).

## 7. Components and their states (D4.48)

All six are specified here; the tracker, skip link and Halka switch are in sections 5 and 6. "Static" = Halka mode, reduced motion or no JS.

### 7.1 CTA buttons (built: `src/site/cta/CtaButtons.tsx` and `cta.module.css`)

Large: 56 px min height, padding 12 x 32, radius 20, `--fs-button`, weight 600. Small: 44 px, padding 8 x 20, radius 14, 16 px. Primary (WhatsApp): `--orange` fill, ink label at 5.74:1, no border. Secondary (Call-back): `--paper` fill with an inset 2 px ink ring. The row wraps and stacks full width at 520 px and below (as built); the WhatsApp button is not drawn without a number and the call-back button then stands alone, filled.

| State | Look | Feedback |
|---|---|---|
| default | as above | J1 / J2 arrive |
| hover (fine pointer) | no colour change | hover wobble, once per 350 ms |
| press | no colour change | full wobble, `tap` on click, cancelled if the touch becomes a scroll |
| focus-visible | the D4.22 ring | none |
| disabled (sending) | opacity 0.7, cursor `progress` | none |
| static | as default | no wobble; pressed = opacity 0.7 |
| forced colors | the secondary gets a 2 px `ButtonText` border (the inset shadow is dropped by the browser) | none |

### 7.2 Chip (Free / Pro)

A non-interactive `<span>`, min height 28 px, padding 4 x 10, radius 14, `--fs-chip` weight 600, normal case, a 2 px ink ring on both. Free: paper fill, ink text 15.69:1. Pro: `--saffron` fill, ink text 5.74:1. Widths (computed at 14 px): "Free" 29.9 px, "Pro" 22.8 px of text. It sits at the end of the "Ab" label row of a card and beside the Kitchen and Serve objects. States: default only. Hover, press and focus do not exist (it is not a control); static is identical; forced colors keep the ring as a border.

### 7.3 Card (the Pehle -> Ab row)

An `<li>` in a `<ul>`, radius 26, no border, padding 16 x 20 on phones and 24 x 28 from 768. Two parts: **Pehle** on `--cool` (label "Pehle" in `small` 600 `--bluegrey`; the line in `body` `--muted`, 5.20:1) and **Ab** on `--sand` (label "Ab" in `small` 600 ink; the line in `lead` 500 ink, 13.94:1; the chip at the end of the label row). A 20 px SVG arrow in ink sits on the seam, absolutely positioned so it adds no height (neither face has an arrow glyph). Phones stack Pehle over Ab, from 768 they sit side by side. Computed heights at 360: 174 or 199 px per card (Pehle is one line, Ab two or three).

| State | Look | Feedback |
|---|---|---|
| default | as above | J4 arrive, index 0 to 4 |
| hover (fine pointer) | no colour change, default cursor (not a link) | hover wobble |
| press | none | full wobble, `tick` on click |
| focus-visible | not focusable: there is nothing to do | none |
| disabled | not applicable | none |
| static | in place | none: a card is not a control, so it has no dim either |

### 7.4 Tally mark

`<p aria-hidden="true">` with three spans "1", "2", "3" in Onest 800 at `--fs-title`, tabular numerals, ink, separated by " - " in `--muted`; there is no slot for a fourth. Hidden from assistive technology because the approved sentence beside it ("Table 7 teesri baar waiter ko bula raha hai.") already says it; it is the visual and haptic twin of that line.

| State | Look | Feedback |
|---|---|---|
| pending | numerals not drawn, space reserved so nothing shifts | none |
| 1, 2 | the numeral arrives: opacity 0 -> 1 and translateY 8 px -> 0, 200 ms `settle`; each a beat sooner on the scroll | `tick` each |
| 3 | the same | `tap` |
| after Serve | stays "1 - 2 - 3", no fourth mark | the fourth tick never comes |
| static | all three printed at once | no vibration |

### 7.5 Status stepper strip

An `<ol>` of five blocks, each (100 % - 4 gaps of 6 px) / 5 wide and 12 px high with a numeral 1 to 5 in `small` tabular Onest below, the Pro chip beside the strip. `aria-hidden`: it illustrates the Serve sentence ("status badla, guest ke phone par dikhta hai"), and naming the five statuses in words would be new, unapproved copy. States are per block:

| State | Look |
|---|---|
| todo | 2 px ink outline, paper fill, ink numeral |
| current | `--saffron` fill inside a 2 px ink ring, numeral in 800 |
| done | ink fill, a paper check icon (SVG) in place of the numeral |

The strip arrives with 320 ms `settle`; moving a block forward is 200 ms `settle`; no haptic (the chapter's `tick` already fired); static shows the Serve beat's last state (B3 picks which block). No hover, press or focus: not a control.

### 7.6 Caption (the persistent AI line)

The microcopy kit's line, verbatim: "Kuch visuals AI se bane hain aur sirf samjhane ke liye hain." `small` 400 in `--muted` on a solid `--paper` pill (radius 14, padding 6 x 10, 5.71:1), `max-width: 22em` (it is 375 px unwrapped at 14 px, so two lines on a phone). It sits bottom-left inside the plate's 10 % margin, beside the first film frame, with the bottom-right corner left empty for the Veo mark; it is inside the sticky plate stage, so it is on screen whenever a film frame is; the same line is in the poster, in the share card and in the static tier's first still. A DOM `figcaption`, never text in the picture. One state only: no hover, press or focus, identical when static; the pill gets a 1 px `CanvasText` border in forced colors.

## 8. Accessibility checklist (D4.49)

Target: WCAG 2.2 AA, checked per step with axe plus the hand checks axe skips.

| Item | Rule | How it is checked |
|---|---|---|
| Targets | at least 44 x 44 px: CTA 56 / 44, tracker cells 65.6 x 56, switch 44, skip link 44; the dialog as built (close 44, checkbox 44, input 52) | a bounding-box test on mobile, tablet and laptop |
| Focus | visible on every control (D4.22), never `outline: none`; not hidden under the bars (`scroll-padding`); hidden bars are `inert` | keyboard pass; forced-colors screenshot |
| Language | `lang="hi-Latn"` on `<html>`; Devanagari later in its own `lang` spans (2.3) | review; TalkBack on the S24 for how it voices hi-Latn (UNVERIFIED) |
| Headings | one h1 (the approved headline); h2 for S2 "Roz ki wahi dikkatein", S3, the S4 lead, S5, S6; h3 for the two problem titles and the five chapter words ("Scan." keeps its period, as approved); no skipped level; cards, tracker and stepper have no headings | an outline test |
| Skip link | first element, "Story chhodo, seedha baat karo", target `#cta` | keyboard pass |
| Motion toggle | "Halka mode (animation kam)", `role="switch"`, on the first screen, remembered; the OS setting is its default | Playwright with `reducedMotion: 'reduce'`, with JS off, and with the switch on |
| Film stills | every state still has its DOM caption (one per object, with its chip); the AI caption persists; no word, number or QR is inside an image | storyboard review |
| Alt text | **alt describes the beat, not the picture**: what changes for the viewer, in one short Hinglish line written from the approved line it sits beside; a decorative duplicate gets `alt=""`; no claim that the copy does not make (new alt text is flagged NEW for the owner) | per-step review |
| Colour | no meaning by colour alone (D4.21); contrast table passes; no orange text; `--muted` only at 14 px or more | the table; hand check of numerals |
| Reflow and text spacing | no horizontal scroll at 320 px; text boxes use `min-height`, never `height`, so line-height 1.5, letter-spacing 0.12 em and word-spacing 0.16 em do not clip (WCAG 1.4.12); viewport meta without `user-scalable=no` | a 320 px screenshot; a text-spacing override test |
| Text size | rem-based clamps; display max is 2.5x its min | Chrome text zoom at 200 % |
| Motion | nothing auto-plays over 5 s; nothing loops; clips scrubbed or one-shot with a pause (6.5) | review |
| Haptics | never the only cue; each has a twin (6.7) | the haptic table |
| Forced colors | focus is an outline; the secondary button, chips and caption pill have real borders | a forced-colors screenshot |
| No product links | nothing links to `/r/*`, `/kitchen`, `/admin*`, `/platform*` | the existing Playwright test |

## UNVERIFIED

- **Nothing was rendered or seen on a real phone.** Hairline legibility at Imbue 300, Imbue's digit style (the "7" in "Table 7"), Onest's colour on the S24 and a low-end Android, and every "reads at 360 px" claim rest on the fonts page's Windows Chrome renders (its own UNVERIFIED) and on advance-width arithmetic. G2 decides D4.11.
- **Computed widths ignore kerning** (an upper bound); card heights are line counts times assumed line-heights and paddings, not a layout; the orange area percentages come from box sizes, not pixels.
- **Scroll-driven animation** (`animation-timeline: scroll(root block)` with a length `animation-range`) is written to the CSS spec and not run; support outside Chromium is not verified. The IntersectionObserver path carries the meaning either way, and the S2 spike is where the range gets tried.
- **`:lang(hi)` matching `hi-Latn`** follows the prefix rule of Selectors 4 and was not tried in a browser. TalkBack's voice for `hi-Latn` is unknown.
- **`text-wrap: balance`** splits quoted here are my minimal-widest-line splits, not Chrome's algorithm.
- **Haptics:** whether a scroll-only visitor ever gets the Chrome activation (the code assumes not), and whether WhatsApp's in-app browser vibrates at all (R6 UNVERIFIED).
- **Face luma tolerance** reads R6's "about 3 %" as 3 % of each face's own luma; the owner or the first stills may prefer an absolute figure.
- **The 2.5x text-size guard** is a rule of thumb, not a WCAG test; forced-colors dropping box-shadow is standard behaviour but was not screenshotted.
- **Sand, cool and bluegrey are my picks**, set before any plate exists. When N0 gives the Problems plate its wall colour, `--cool` may move by a step to match its temperature; the contrast pairs would then be re-run (the script is a ten-line change).
- **The 6.4:1 figure:** the source of the old number is not found; only the corrected 5.74:1 is computed.

## Handoffs

- **D5 and N0 (stills):** keep the story 10 % inside every edge (R6), the bottom-left corner clear for the caption pill and the bottom-right clear for the Veo mark; the tent glow in the plate is `#F7761A` and appears first in H-1, strongly only from T-3; the S2 plate's wall is a half step cooler, faces keep their luma within the D4.20 tolerance; every plate also needs its static-pair and per-beat stills for Halka mode.
- **B2 (shell):** `src/site/fonts.ts`, `src/site/tokens.css`, the bars, the tracker, the Halka switch and its inline script, the `compact` prop on `CtaButtons`. One-line edits to the built CTA: `font-size` to `var(--fs-button)`; the D4.22 focus ring with the paper halo; the forced-colors border on the secondary button; the dialog's 0.22 s `ease-out` to 0.2 s `var(--ease-settle)`; `.plain` to the 120 ms token; its "6.4:1" comment to 5.74:1.
- **B3 (chapters):** measure the story act against item 7 of 6.5 (target 8.5, hard fail 9.0) and S3's 1.7; keep one event and one hold per chapter.
- **Docs:** `design-site.md` and `interaction-lessons.md` (lesson 14) say 6.4:1; both should say 5.74:1 at the next docs step; `RESUME-HERE.md` should move fonts, palette and nav from "not decided" to "decided (D-A19)".

## 9. The ledger

| ID | Section | Decision | Reason or value |
|---|---|---|---|
| D4.1 | 1 | Mood: clear, tactile, warm | G0 loves; the arc "weight, then release" |
| D4.2 | 1 | The one metaphor: the restaurant counter that clears | it is the story's device; passes the swap test |
| D4.3 | 1 | Material: flat paper, sand cards, 2 px ink strokes, 1 px hairlines, no blur, glass, gradient or shadow blur | tactility lives in the plates and in jelly |
| D4.4 | 1 | Three exclusions: no glow, no borrowed look, no loud type | slop tells 1 and 9; the taste-rules hates; RESUME "Do not redo" |
| D4.5 | 2.1 | Imbue (display) + Onest (all else), no third family | OFL, 76,976 B vs 150 KB; x-heights 0.523 / 0.527 |
| D4.6 | 2.1 | Weights: Imbue 300 (600 on "Ab yeh hai" only); Onest 400 / 500 / 600 / 800; no italics, no faux bold | the fat-face side is the Hungry Tiger look |
| D4.7 | 2.2 | Nine roles, fluid 360 to 1440; display 48 to 120 px (2.5x) | 2 lines at 360 (300 of 328 px, Chrome-confirmed) |
| D4.8 | 2.2 | Line-height 0.96 / 1.0 / 1.04 / 1.12 / 1.45 / 1.55; Imbue tracking 0 + word-spacing +0.06em; Onest titles -0.02em | fonts page: -0.01em closed up "dekh lenge" |
| D4.9 | 2.3 | Hinglish rules: `hi-Latn`, balance and pretty, `hyphens: manual`, nbsp in "Table 7", Onest tabular numerals | "tak" widow fixed by balance (194 px split) |
| D4.10 | 2.4 | next/font: latin only, preload Imbue only, `swap`, Onest `preload: false`, self-hosted | confirmed next/font behaviour |
| D4.11 | 2.4 | Hairline switch: `--display-wght: 400; --display-opsz: 60` if G2 shows shimmer | the doubt is about phones nobody has looked at |
| D4.12 | 2.5 | All approved headlines fit in at most 2 lines at 360; h1 gets 9 columns from 1280 | widest 300 / 328 px; 750 px at 1440 |
| D4.13 | 2.3 | Indic later via `:lang(hi-Deva)` and `lang="hi-Deva"`, never `:lang(hi)` | prefix matching would hit `hi-Latn` |
| D4.14 | 3.1 | Keep the built neutrals; add sand #f6efe3, cool #f1f3f1, bluegrey #4f6572, the alias `--saffron` | every pair passes except the fenced ones |
| D4.15 | 3.3 | Orange is a fill; ink on orange is 5.74:1 (not 6.4); state-carrying orange gets a 2 px ink ring | orange vs paper 2.73, vs sand 2.43 |
| D4.16 | 3.3 | Orange is never text; emergency shades on paper only | #c24a00 on sand is 4.30 (fails) |
| D4.17 | 3.3 | Saffron only for components that exist from the turn, grep-enforced; the CTA keeps `--orange` | WhatsApp button 8.0 % of a phone screen before the turn |
| D4.18 | 3.3 | S1 paper, S2 cool, S3 to S6 paper; 480 ms crossfade at the turn | colour is the arc |
| D4.19 | 3.3 | Cool counter: `--cool` and `--bluegrey` in UI; teal and navy only as costume swatches | R6 fix 1 (8 to 10 % cool) |
| D4.20 | 3.3 | Faces only inside plates; no text over faces; face luma within 3 % of its own value per face | ink over Monk 7 is 2.70; tolerance +-2.9 / 3.9 / 5.8 |
| D4.21 | 3.3 | Colour never alone: every state has a word, numeral or icon | WCAG 1.4.1; guardrail 6 |
| D4.22 | 3.3 | Focus ring: 3 px ink outline, 3 px offset, 3 px paper halo | 15.69:1 on paper; survives forced colors |
| D4.23 | 3.4 | Light-only for launch; `color-scheme: light` | colour is the arc; double QA otherwise |
| D4.24 | 4 | Space scale 4 to 128 (twelve steps); fluid section padding 64 to 96 | built 12 and 20 already exist |
| D4.25 | 4 | Radii 8 / 14 / 20 / 26 / 50 % | the CTA's own radii |
| D4.26 | 4 | Elevation by separation: flat, bars with a 1 px edge, dialog ring + scrim | no glow |
| D4.27 | 4 | Grid 4 / 8 / 12 columns, margins 16 / 32 / 40, gutters 16 / 24 / 24, content max 1200 | columns 70 / 67 / 78 px |
| D4.28 | 4 | Body max 31 em (about 66 characters), lead 26 em, caption 22 em | 0.469 em per character, measured |
| D4.29 | 4 | Targets 44 px, main CTA 56 px, 8 px apart | design-site |
| D4.30 | 5 | Tracker: bottom dock below 768, top bar from 768; bars 52 / 64 / 72 px | 8.1 % and 8.8 % of 640, inside R6's 10 % |
| D4.31 | 5 | The tracker exists from S4 on | nothing to fill earlier; saffron only after the turn |
| D4.32 | 5 | States by IntersectionObserver, fill by `animation-timeline: scroll(root block)` with a ResizeObserver-written range | meaning never CSS-only |
| D4.33 | 5 | `tick` once per chapter, forward only, with node fill, underline and check as the twin | `haptics.ts` rules; lesson 17 |
| D4.34 | 5 | Skip link first, hidden until focus, to `#cta` | the bar CTA is the visible shortcut |
| D4.35 | 5 | Persistent CTA = the real `CtaButtons` small, in the top bar, `compact` below 1280 | 315 of 328 px at 360 |
| D4.36 | 5 | Focus order = DOM order; header, nav with the approved S4 lead as its label, `aria-current="step"`, no live region, `scroll-padding` | WCAG 2.2 focus not obscured |
| D4.37 | 5 | No JS = static tier by construction; reduced motion uses the discrete states | design-site |
| D4.38 | 6 | Two easings: settle (0.22, 1, 0.36, 1) and leave (0.32, 0, 0.67, 0) | arrive and leave are the only two verbs |
| D4.39 | 6 | Ladder 120 / 200 / 320 / 480 ms plus the jelly times | the dialog's 220 becomes 200 |
| D4.40 | 6 | Three jelly roles with the D-18 numbers; derived hover 0.084 / 4.6 / 0.595 s, arrive 0.084 / 0.68 s | `settings.ts` |
| D4.41 | 6 | Jelly only in J1 to J5 (hero pair, closing pair, bar CTA, five cards, the tent card) | D-15; flagged against guardrail 3 |
| D4.42 | 6 | Counter objects leave with a plain 200 ms `leave` slide to frame right, reversed on scroll up | guardrail 3 |
| D4.43 | 6 | One mover at a time, 320 ms between starts, skip never stack, holds of 0.5 viewport, native scroll, nothing loops | no scroll-jacking |
| D4.44 | 6 | Page length target 8.5 viewports, hard fail 9.0; S3 1.7, S4 2.6; total 8.3 | S3 computed 1,067 px |
| D4.45 | 6 | Halka mode: one static tier, one switch for motion and haptics, `rm:v1:motion`, set before first paint | design-site; lessons 11 to 13 |
| D4.46 | 6 | Reduced motion = the static tier plus 200 ms opacity crossfades | crossfades stay, movement stops |
| D4.47 | 6 | Haptic map: seven events, each with a twin; never on exits, the switch, the stepper | `haptics.ts` patterns |
| D4.48 | 7 | Six components with their states | the inventory in section 7 |
| D4.49 | 8 | WCAG 2.2 AA checklist with the alt-text rule "alt describes the beat" | design-site |
| D4.50 | Handoffs | Correct 6.4:1 to 5.74:1 in three places; one-line CTA edits for B2 | computed |

### Decision text for 01-decisions.md

- **D-A19** | 2026-12-05 | **D4 design system for the site** (details and the ledger D4.1 to D4.50 in `design/design-system-site.md`): mood clear, tactile, warm; metaphor the restaurant counter that clears; type = Imbue 300 for display (opsz pinned 100, wght and opsz switchable to 400 / 60 if G2 shows shimmer) + Onest 400 / 500 / 600 / 800, nine roles on a fluid 360 to 1440 px scale (display 48 to 120 px), preload only Imbue, every approved headline at most two lines at 360; palette = the CTA's built neutrals plus sand #f6efe3, cool #f1f3f1, bluegrey #4f6572, orange only as a fill (ink on orange is 5.74:1, not the 6.4:1 written in design-site.md, with an ink ring whenever orange carries a state), `--saffron` only for components that exist after the turn, colour never alone, light-only for launch; navigation = the order tracker (Scan, Order, Kitchen, Serve, Bill) as a bottom dock below 768 px and in the top bar from 768 px, present from S4, states by IntersectionObserver and the fill by `animation-timeline: scroll(root block)`, one `tick` per chapter with a visual twin, the persistent CTA (the real `CtaButtons`) in the top bar, a skip link that shows on focus; motion = two easings (settle cubic-bezier(0.22, 1, 0.36, 1), leave cubic-bezier(0.32, 0, 0.67, 0)), a 120 / 200 / 320 / 480 ms ladder, jelly in exactly five places (hero pair, closing pair, bar CTA, the five Pehle -> Ab cards, the blank tent card) and plain 200 ms slides for every clearing object, one mover at a time, story act at most 8.5 viewports (hard fail 9.0), Halka mode as the designed static tier with one switch for motion and haptics, a seven-event haptic map. | agent, delegated by D-11 | the contrast, type-fit and layout tables in `design/design-system-site.md` (computed 2026-12-05 with fontTools and the WCAG formula; the method reproduces Chrome 158's two-line h1 at 48 px); the fonts page rows marked confirmed; guardrails of `strategy/concepts-round2.md`; no render or phone check yet | M | G2 on the S24 and a low-end Android shows hairline shimmer at wght 300 (flip the switch, D4.11) or the Imbue voice is rejected at G1 (fonts page #2 or #3); the S2 spike shows the bars cover plate content, the scroll range misbehaves, or the page measures over 9 viewports; the owner wants no jelly on the five cards (guardrail 3 reading, D4.41) | proposed (open to the owner's veto at G1)
