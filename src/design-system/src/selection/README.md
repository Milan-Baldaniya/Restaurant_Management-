# Selection

M3 Selection controls.

| Component | Target | Status |
|---|---|---|
| **Checkbox** | **30** | **BUILT — 30/30** · `M3Checkbox.jsx` · proof `../../proof/checkbox/` · figma + connect QUEUED |
| Radio button | 20 | queued — inherits the #67 row-target fix |
| Switch | 32 | queued — #111 Google Blue remap, #112 the one control with a correct target |
| Chips | 128 | queued — #68 32 dp height, #71 baked colours |
| Sliders (3 sets) | 120 + 120 + 60 | **FAMILY CLOSED — all three BUILT** |

## Checkbox — 30 of 30

Target verified in the .fig before building: `/Checkboxes/components/` lists exactly thirty symbols
— `type`(6) × `state`(5). No seed correction needed.

### Measured geometry (.fig, not the extraction)

| Part | Value |
|---|---|
| root frame | **48 × 48**, padding 4 — already meets the target (#146) |
| state layer | 40 × 40, radius 100 |
| container | 18 × 18, radius 2; unselected `inset 0 0 0 2px`, selected/indeterminate filled |
| glyph | 24 × 24 centred — `CheckSmall` / `CheckIndeterminateSmall` |

### Rulings applied

- **#65 — error layers are the error ROLE.** The extraction bakes `rgba(179,38,30,0.08 / 0.12)`, the
  light-scheme red frozen into every error variant. Here the layer is `color-mix` of the `error`
  role at a token opacity, so it follows the scheme. The proof reads the composed layer out of the
  live DOM per mode and prints it beside the resolved role.
- **#66 — disabled is per-part.** The kit sets `opacity: 0.38` on the whole 48 dp frame, fading the
  state layer and focus ring along with the box. Here the container carries 12%, content 38%, and the
  element stays fully opaque — the proof asserts `opacity === 1` on all six disabled variants.
- **#67 — the box is 18 dp, the target is the row.** With a label the row is the control: `min-height`
  48, `role="checkbox"` on the row, and clicking the text toggles. Standalone keeps the kit's padded
  48 dp box. **This is the fix that also covers radio buttons and chips** — those inherit the pattern
  rather than restating it.
- **#146 (new)** — corrects #67's measurement: the kit's frame is 48, not 40–44.
- **#147 (new)** — in HC, `error` and `primary` resolve to nearly the same near-white, so error state
  cannot rest on colour. `supportingText` + `aria-invalid` carry it.

### State-layer opacities

From the token scale — hover 8 / focus 10 / pressed 10 / drag 16. The kit draws focus and pressed at
12; the tokens win so the checkbox behaves like every other control here. Same call as #143.

Also seen and not reproduced: the five `Pressed` symbols bake a static **ripple wedge** SVG at 20%
opacity — a motion frame captured in the design file. A ripple is animation, not geometry.

### Accessibility

`role="checkbox"` with `aria-checked={true | false | "mixed"}` — indeterminate is a real ARIA state,
not a third visual. Space and Enter toggle. `aria-invalid` on the three error types.

### Status

| Step | Status |
|---|---|
| Code — 30 of 30 | **DONE** |
| Render proof — 4 modes | **DONE** — `library/proof/checkbox/checkbox-{light,dark,lighthc,darkhc}.png` |
| Zero-literal sweep | **DONE** — 24 authored files, 0 literals |
| Figma + Code Connect | **QUEUED** — `../../code-connect/M3Checkbox.md` |

## Build defects fixed after owner review (run 20)

Two defects shipped in the first cut and were caught by eye, not by the audits:

- **148 — `aria-checked` was wrong on 10 of 30.** `'unselected'.indexOf('selected')` is 2, so every
  unselected type reported itself checked. It also gave disabled-unselected a container fill and
  inverted the toggle from the off state. Everything now derives from one `on` flag.
- **149 — the 24 dp glyph was not centred** on the 18 dp box. An over-sized grid item aligns to the
  track start, so the mark sat low-right. Centred absolutely; it now overhangs 3 dp evenly.

The proof board gained a **live aria-checked audit** as a result — the mounted count and the 48 dp
target audit both passed while these were broken, because neither asks whether the component is
*correct*, only whether it is *there*.

## Radio button · 10 of 10 (#152)

`M3Radio` + `M3RadioGroup`. Target verified in the .fig first: `Selected`(2) × `State`(5) = **10**.
The seed inventory said 20; there is no third axis.

Geometry from `SelectedTrueStateEnabled` (node 51739:4609): root **48 × 48**, container 40 r100,
state layer 40 pad 8, glyph 24. Unlike the checkbox (#146), the kit already ships the 48 dp frame.

### Rulings applied

- **#100 / #67** — with a label the **whole row** is the control: `role="radio"` and the click live on
  the row, so the text is not dead space. Standalone keeps the padded 48 dp box. Audited live on the
  board: 5 radios, 0 under 48, smallest 48 × 48.
- **#99** — no per-radio error variant, and none invented. `M3RadioGroup` takes `error` +
  `supportingText`, sets `aria-invalid` on the radiogroup and wires `aria-describedby`.
- **#147** — the group **warns** if `error` is set without `supportingText`. The board proves why:
  in darkHc `error` #FFF9F9 and `primary` #FFF9FF are **6/255 apart** — indistinguishable. The words
  are the error signal; the colour is decoration.
- **#101** — selection is a shape: two kit glyphs (`RadioButtonUnchecked` → `RadioButtonChecked`),
  both painting with `currentColor`, so the dot survives forced-colors where a fill would not.
- **#148** — `checked` is a boolean the caller owns, never inferred from a variant-name substring.

### Keyboard

One tab stop per group (roving tabindex, owned by the selected member). Arrows move selection **and**
focus together — the ARIA radiogroup contract — skipping disabled members; Home/End jump to the ends.
Audited live: 4 radios, 1 tab stop, 1 checked.

### Proof

`library/proof/radio/radio-{light,dark,lighthc,darkhc}.{html,png}` — 10/10 mounted per mode, with
three banners: the shared semantics audit (26/26 aria-checked, 4/4 groups ≤1 checked, 4/4 groups
≤1 tab stop), the target audit, and the keyboard audit.

## Suggestion chip · 48 of 48 — Chips set 1 of 5

`M3SuggestionChip.jsx`. Target **verified in the .fig before building** (frame node 53923:28679):
`Style`(2) × `State`(6) × `Selected`(2) × `Show icon`(2) = 48. Seed agreed — the first chips set
where it did.

### Measured

| | unselected | selected |
|---|---|---|
| elevated | surface-container-low + level-1 shadow | secondary-container, shadow kept |
| outlined | no fill + 1 dp outline-variant | secondary-container, **stroke removed** |

Container h 32 · r 8 · pad 6/16 (left 8 with icon) · gap 8 · icon 18 · label labelLarge.
Disabled: on-surface-variant @ 12%, no shadow, 38% content. Dragged: level-3 shadow + 16% layer.

### Rulings

- **#68** — 32 dp is a proportion. A chip has no label row to grow into, so the target is a
  transparent 48 dp box around the visual. `bare` opts out only inside an already-48 dp row.
- **#69** — radius 8 on every suggestion-chip body; the kit's drift to 4 is elsewhere.
- **#71** — chips shipped fully baked. Zero literals here; the proof prints resolved roles per mode.
- **#60 class** — outline-variant measures 1.62:1. Kept at rest for fidelity, promoted to `outline`
  in high contrast, where an outlined chip's edge is its only delimiter.
- **#153** — selection is fill-only in the kit and disabled erases the fill. The check is applied
  automatically when disabled; `showSelectedCheck` opts enabled chips in.

### Both audits, live in the proof

Geometry: **52 chips · 0 under 48 dp · smallest target 48 · visual 32**, plus width against the .fig
— **no-icon 67 / with-icon 85** — and **leading glyphs painted 24 / 24** (#155: a height-only receipt
passed 24 variants that were missing their icon and 26 px narrow).
Semantics: **aria 48/48 · distinct 20/20 (4 pressed pairs exempt) · disabled 10/10 · unnamed 0**,
banner painted as the first child of `#root` so a capture cannot crop it.

## Filter chip · 96 of 96 — Chips set 2 of 5

`M3FilterChip.jsx`. Target **verified in the .fig before building** (frame node 53923:28270):
`Style`(2) × `Configuration`(Label only | Label & leading icon) × `State`(6) × `Selected`(2)
× `Show trailing icon`(2) = 96. Seed agrees.

### Measured

| | unselected | selected |
|---|---|---|
| elevated | surface-container-low + level-1 shadow | secondary-container, shadow kept |
| outlined | no fill + 1 dp outline-variant | secondary-container, **stroke removed** |
| disabled · elevated | on-surface-variant @ 12%, flat | same |
| disabled · outlined | **stroke at 12%, still no fill** | same |

h 32 · r 8 · gap 8 · glyphs 18 · label labelLarge. Padding **16 on a text-adjacent edge, 8 on a
glyph-adjacent edge**, giving the file's three widths: **67** label only · **85** one glyph ·
**103** both. Trailing glyph is `ArrowDropDown`.

### Selection is not colour-only here — no #153 deviation needed

Every selected body in the kit renders `Check` in the leading slot: replacing the leading icon where
there is one, appearing where there is none. That is why a selected label-only chip measures 85
rather than 67. The cue survives high contrast, forced-colors, and the disabled collapse that forced
the suggestion chip's deviation.

### Audits (I1–I4)

Geometry: **102 chips · 0 under 48 dp · smallest target 48 · visual 32 · widths 67/85/103 all matching
the .fig · glyphs painted 124/124**.
Semantics: **aria 102/102 · distinct 40/40 (8 pressed exempt) · disabled 18/18 · unnamed 0**.
Canary: **1/1 caught** — a tile that declares selected while reporting `aria-pressed="false"`.

## Assistive chip · 48 of 48 — Chips set 3 of 5

`M3AssistiveChip.jsx`. Target **verified in the .fig before building** (nodes 53923:28090–28267):
`Style`(2) × `Configuration`(4) × `State`(6) = 48. Seed agreed.

### An action, not a toggle — and the file says so

There is **no `Selected` axis** in any of the 48 variant names (#157), where Suggestion and Filter
carry one in every name. So: `role="button"` + `aria-disabled`, and never `aria-pressed`. The proof
asserts this positively — *actions carry no toggle aria: 52/52* — and its canary is an action that
wrongly claims to be a toggle.

### Measured

| | label only | any leading slot |
|---|---|---|
| width | 67 | 85 |
| padding | 6/16 | 6/16/6/8, gap 8, slot 18 |

Height 32, radius 8. Elevated: surface-container-low + level-1 shadow, level 3 dragged, flat disabled.
Outlined: no fill + 1 dp outline-variant — and **the stroke survives disabled at 12%**, where the
suggestion chip's does not.

### Three kinds of leading content (#156)

- `icon` — Material glyph in `currentColor`. **Re-themes.** Tokenised.
- `favicon` — the kit's own bitmap, copied verbatim. **Does not re-theme, by design.**
- `brand` — **the library ships no artwork.** An 18 dp slot is reserved and drawn as a neutral dashed
  disc; the consumer passes `brandIcon` (or `brandSrc` for a single-image mark).

The zero-literal rule governs chrome. Artwork is the one thing that legitimately comes from outside
the token system, and it arrives as an asset or a slot — never as an inline colour in the source.

### Both audits, live in the proof

Geometry: **52 chips · 0 under 48 dp · width label-only 67 (fig 67) · with slot 85 (fig 85) · 0 wrong
· content painted 39/39, of which 13 brand slots deliberately reserved**.
Semantics: **actions carry no toggle aria 52/52 · disabled 8/8 · unnamed 0 · canary caught 1/1**.

## Input chip · 48 of 48 — Chips set 4 of 5

`M3InputChip.jsx`. Target **verified in the .fig first** (node 53923:27888): Configuration(3) ×
State(4) × Selected(2) × Show closing icon(2). Our own doc claimed six configurations — same total,
wrong axes (#158).

### Measured

| configuration | close=false | close=true | radius | padding |
|---|---|---|---|---|
| label only | 59 × 32 | 81 × 32 | 8 | 6/16 · 6 8 6 12 |
| label & leading icon | 81 × 32 | 103 × 32 | 8 | 6 12 6 8 · 6 8 6 8 |
| label & avatar | 83 × 32 | 105 × 32 | **30** (#159) | 4 12 4 4 · 4 8 4 4 |

gap 8 · leading glyph 18 · avatar 24 · close 18 · label labelLarge.
Selected fills with secondary-container **and drops the outline**; unselected is a 1 dp
outline-variant stroke, promoted to `outline` in HC (#60 class).

**No pressed, no disabled** — the kit ships neither (#70). A value is not a command.

### The remove control (#160)

A real sibling `<button>`, not decoration: its own 48 dp target, its own name — `"Remove Priya
Patel"`, never `"Remove"` — its own focus ring, and it stops the click reaching the body. The proof
measures and audits both controls independently.

### Both audits

Geometry: `51 chips · 0 under 48 · visual height 32 · chrome width 0 wrong of 51 · slots painted
61/61 · remove buttons 27 · remove under 48 dp 0`.
Semantics: `aria 51/51 · distinct 24/24 · remove names the value 27/27 · remove keyboard-reachable
27/27 · unnamed 0 · canary 2/2 caught`.

**Width is checked as chrome, not total** — total minus the label run. The .fig totals are for
"Label" in Roboto, and this build renders the fallback stack, so a total-width check would fail on a
font substitution rather than on anything the component owns. The file's totals decompose cleanly:
59 = 24 + 35, 81 = 46 + 35, 103 = 68 + 35, 83 = 48 + 35, 105 = 70 + 35.

## Chip group · 8 of 8 — Chips set 5 of 5, and the family closes at 248

`M3ChipGroup.jsx`. Target **verified in the .fig before building**: eight symbols,
`Type`(4) × `Layout`(2), nodes 57376:5530 / 57377:5752 and siblings. Seed agreed.

It **composes** the four chip components. Nothing about a chip is re-implemented; this file owns
flow, scroll, roles and keyboard.

### The container role is a claim about the children

| type | role | why |
|---|---|---|
| filter · suggestion | `group` | a multi-select set of **toggles**; each chip keeps `aria-pressed` |
| assistive | `group` | **actions** — no selection anywhere in the group (#157) |
| input | `list` + `listitem` per chip | a list of removable **values**, each with its own × (#160) |

`aria-multiselectable` is deliberately absent: it is valid only on listbox/tree/grid, and these
children are buttons, not options. Claiming it would be #148 in a new costume — an ARIA promise the
markup cannot honour. The multi-select fact travels as `data-m3-group-select` for the audit.

### Keyboard

One tab stop per group (roving tabindex over the chip bodies), arrows to move, Home/End to jump;
the wrapped layout also takes Up/Down. In an input group the **active** chip's remove button is
tabbable, so Tab reaches the × of the chip you are on and mouse-free removal survives (#160).
Roving is applied to the rendered DOM, not threaded through every chip's props — the four chip
components already emit `data-m3-chip`, and a group should not need each child to opt in.

### Geometry — and two things the file cannot be copied on

- **#161** — the file's 48 / 96 heights are clipped frames around nine chips, not component heights.
  Nine chips at 360 wrap to three rows; 96 shows two. The group pins nothing and grows in whole
  48 dp rows.
- **#162** — the file's 8 dp frame padding and 16 dp row gap are already inside our chips' 48 dp
  target boxes. Applying both again rendered a 74 dp row. Both are 0 here and the file's geometry
  falls out exactly. The 8 dp **column** gap is applied: the target box pads vertically only.
- The single row scrolls with the scrollbar gutter suppressed — a visible gutter added 10 dp and put
  the row at 58. Chip rows are swiped or arrowed, and keyboard reach is the roving tabindex.

### Both audits, live in the proof

I1 flow: `groups 8 · single row height 48 (fig 48) · wrapped rows 3/4 × 48 dp · gaps correct 8/8 ·
rows that scroll 4/4 · rows that wrap 4/4 · flow errors 0`.
I2 roles and keyboard: `role matches type 8/8 · group named 8/8 · one tab stop 8/8 · every chip
arrow-reachable 8/8 · listitem per chip 2/2 · action groups carry no toggle state 2/2`.
I4 canary: `3 / 3 caught` — an input group claiming `role="group"`, a group with three tab stops,
and an unnamed group.

## Date & time pickers — building block 1 of 9: calendar cell · 22 of 22

`M3CalendarCell.jsx` (+ `M3CalendarMonth.jsx`, the semantic host — composition, 0 variants).
Kit set `.Building Blocks/Local M3 calendar cell`, nodes 51954:18822…18913.

**Target verified against the .fig FIRST: 22.** /METADATA.md says "Type: 6, State: 6", which reads as
36; enumerating the set gives 22, and the seed's `|22|` was right (#168). The absences are meaningful:

| Type | enabled | hovered | focused | pressed | disabled | n |
|---|---|---|---|---|---|---|
| default | · | · | · | · | · | 5 |
| today | · | · | · | · | · | 5 |
| selected | · | · | · | · | — | 4 |
| selected (middle) | · | · | · | · | — | 4 |
| prev/next | · | · | · | — | — | 3 |
| null | · | — | — | — | — | 1 |

`CALENDAR_CELL_VARIANTS` exports that table, so the proof mounts the 22 the file ships rather than a
30-cell cross-product.

**Geometry (measured, exact):** outer 48 × 48 · pill 40 × 40 · radius full · date 12 / 16 at 0.1
tracking · focus indicator 44 × 44 inset 2. **The 48 dp target is native** — unlike chips (#68) and
checkbox (#67), this block needs no padded target box.

**Today vs selected are distinguished by geometry, not colour** (#101, #147): a 1 dp primary ring vs a
filled primary pill, and `aria-current="date"` vs `aria-selected="true"`. Both survive high contrast.

**Findings this run:** #163 prev/next drawn at the disabled opacity while enabled · #164 blanket
wrapper opacity on disabled (the #66 pattern) · #165 focus layer 12% vs the token's 10% · #166 in dark
high contrast prev-next ≡ default, an INTENDED collapse named in the proof · #167 the range band's
±13.8 offsets are frame-width-specific · #168 the metadata/target mismatch above.

Proof: `../../proof/datepicker/cell-{light,dark,lighthc,darkhc}.png` — 22/22 mounted, I1 complete
geometry, I2 grid semantics, I4 canary red, in all four modes. Figma + Code Connect QUEUED.

## Date & time pickers — building block 2 of 9: hour cell · 6 of 6

`M3HourCell.jsx` (+ `M3HourListbox.jsx`, the minimal semantic host — composition, 0 variants).
Kit set nodes 52949:28087…28109.

**Target verified against the .fig FIRST: 6** — `Selected` false/true × `State` enabled/hovered/
focused. **No pressed and no disabled body exists in the set.** Confirms the seed's `|6|`.

Do not merge this with the set next to it: 51954:189xx has identical VARIANT NAMES but labels its text
node "Year", measures 88 × 52 / 72 × 36, and ships 9 bodies (#172). The label node and the geometry are
what distinguish them, not the variant names.

**Geometry (measured, exact):** outer 48 × 48 · container full-bleed, radius full · label 16 / 24 at
0.5 tracking (= `bodyLarge`, so the tracking is the token's own — unlike the calendar cell's 0.1).
The 48 dp target is native again.

**The selected cell carries the dial hand.** `.Building Blocks/hour-line` is a slot in the file
(`propSlot`), absolutely positioned 48 × 48 and tinted with the selected ink. It is content, not an
axis — its 24 angles are their own building block, built later. `hourLine` takes that element.

**Selection survives high contrast (#147)** by presence-of-fill, not by hue: selected is a filled
pill, unselected has no fill at all. That cannot collapse the way two neutral inks did in #166.

**Findings:** #169 Roboto here vs Google Sans Text on the calendar cell · #170 the selected focus layer
is a dark wash on a dark fill · #171 no focus indicator anywhere in the set · #172 the Year/Hour
look-alike sets.

Proof: `../../proof/datepicker/hour-{light,dark,lighthc,darkhc}.png` — 6/6 mounted, **15 checks each
with its own canary reading red (I7)**, in all four modes. Figma + Code Connect QUEUED.

## Date & time pickers — building block 3 of 9: year cell · 9 of 9

`M3YearCell.jsx` (+ `M3YearListbox.jsx`, the 3-column semantic host — composition, 0 variants).
Kit set nodes 51954:18919…18953 — the set separated from the hour cell in #172.

**Target verified against the .fig FIRST: 9.** Selected=False × {enabled, hovered, focused, pressed,
disabled} = 5; Selected=True × {enabled, hovered, focused, pressed} = 4. A chosen year has no disabled
body. Confirms the seed's `|9|`.

**Geometry (measured, exact):** frame 88 × 52 · container 72 × 36 · radius full once anything paints ·
label 16 / 24, **weight 400 unselected / 500 selected** · focus indicator 76 × 40 at inset 6.

**Four dimensions here have no token** — 88, 52, 72 and 36 are all off the spacing scale (which runs
1–8, 10, 12, 14, 16, 20, 24 × 4 dp), so they live in `YEAR_MEASURED`. Reaching for a `spacing[13]`
that does not exist yields `undefined`, which silently collapsed the cell to 88 × 24 on the first
render — caught by checks G1/G2/G4, not by eye.

**The heavier selected label (#173)** is a second, non-colour selection cue and is checked (G6).
**This set corrects the hour set (#174):** its selected state layer is on-primary over the primary
fill, where the hour set uses on-primary-container at 12%.

**Focus:** the file's own 76 × 40 indicator at inset 6 sits on the surface AROUND the 72 dp container,
which is why a single `secondary` ring clears 3:1 for both selections here — 5.85:1 light, 10.02:1
dark, 14.46:1 lightHC, 16.46:1 darkHC — while the full-bleed hour cell needed a role-aware ring.

Proof: `../../proof/datepicker/year-{light,dark,lighthc,darkhc}.png` — 9/9 mounted, **19 checks each
with its own canary reading red**, in all four modes. Figma + Code Connect QUEUED.

## Date & time pickers — building block 4 of 9: menu button · 5 of 5

`M3MenuButton.jsx`. Kit set `.Building Blocks/Menu button`, nodes 51954:18958…18974 — the month/year
dropdown in the picker header.

**Target verified against the .fig FIRST: 5.** `State` = enabled · hovered · focused · pressed ·
disabled, and no other axis. Confirms /METADATA.md's "State: 5" and the seed's `|5|`.

**Geometry (measured, exact):** state layer 40 dp tall, radius full · padding 10 / 4 / 10 / 8 (the
file's asymmetry: 8 before the label, 4 after the arrow) · gap 8 · label 14 / 20 weight 500 · arrow
18 × 18. The file's 73 dp width is the label's own — the control is **content-sized**, not pinned.

**Findings:** #176 the arrow's fill is baked white and therefore invisible — rendered in the label's ink
instead · #177 40 dp fails the 48 dp target, so a transparent 48 dp box wraps the visual and receives
the pointer (third component in the #67/#68 class, and the first where the label row cannot serve as
the target, because this control *is* its label) · #164 disabled puts 38% on the ink, not a blanket
wrapper opacity.

**Semantics:** it opens a menu, so `aria-haspopup="menu"` plus a live `aria-expanded`, and check A6
requires the **arrow to change when the attribute does** — an announced state that the glyph
contradicts is the #148 failure in another costume.

**The arrow is the kit's glyph, not a drawing.** It renders through `M3Icon name="ArrowDropDown"`,
resolving the verbatim path from the extracted 412-glyph map — so a consuming page must load
`m3-icon-paths.full.js` or call `registerM3Icons`. The first cut hand-authored an equivalent triangle
and commented it as the kit's geometry (#178); check **G7** now compares the rendered `d` to the
extracted string character-for-character, and the old triangle is its canary.

Proof: `../../proof/datepicker/menubutton-{light,dark,lighthc,darkhc}.png` — 5/5 mounted, **15 checks
each red AND discriminating (I7 + I8)**, focus ring 5.85 / 7.71 / 14.46 / 16.46 : 1, in all four modes.
Figma + Code Connect QUEUED.

## Date & time pickers — building block 5 of 9: period selector · 12 of 12

`M3PeriodSelector.jsx`. Two kit sets, one component with an `orientation`:
vertical 52949:28133… (52 × 80) and horizontal 52949:28176… (216 × 38).

**Target verified against the .fig FIRST: 12** — 6 per orientation. AM/PM = False | True × State =
enabled · hovered · focused. **No pressed and no disabled body in either set.** Confirms the seed's
`|6|` + `|6|`.

**Geometry (measured, exact):** container radius 8, fill surface-container-high, 1 dp inset ring in
`outline` · each half bordered 1 dp on all four sides, so the shared edge reads as the divider ·
selected fill tertiary-container with on-tertiary-container ink (#180) · label Roboto 16 / 24 at 0.15
tracking, weight 500 · vertical halves 40 dp, horizontal 108 × 38.

**#179 — the halves do not reach 48 dp, and that is reported rather than patched.** Growing them inside
the file's 80 dp frame would make two 48 dp targets overlap, which is worse than a small target. The
default is the file's geometry with an honest failing badge; `touchTarget` grows halves to 48 and the
check passes. The board shows both side by side.

**Semantics:** one choice of two, so `role="radiogroup"` with two `role="radio"` halves —
`aria-checked` on **both**, exactly one checked, one tab stop, arrows switching, each half naming what
it means ("AM, before noon"), and no `aria-pressed` anywhere. A toggle pair would announce two
independent pressed states, which is not what this control is.

**#181 — the focus ring follows the fill.** A fixed `secondary` ring measured 1.61:1 against the
tertiary fill in light high contrast; the ring is now on-tertiary-container over a selected half and
secondary over an unselected one — 7.2 / 7.2 / 9.92 / 12.91 : 1 across the four modes.

Proof: `../../proof/datepicker/period-{light,dark,lighthc,darkhc}.png` — 12/12 mounted, **15 checks
each red AND discriminating (I7 + I8)**, in all four modes. Figma + Code Connect QUEUED.

## Date & time pickers — building block 6 of 9: time fields · 4 of 4

`M3TimeField.jsx`. Two kit sets, 2 variants each:
`display` 52949:28115 / 28118 and `input` 52949:28127 / 28122. Confirms the seed's
`.BB Input |2|` + `Direct-input |2|`.

**#182 — the file cannot tell you which set is which.** Both name their variants `Selected=False` /
`Selected=True`. They are distinguished by geometry and content, so they are named for what they are:

| | display | input |
|---|---|---|
| frame | 96 × 80 | 96 × 72 field + 7 gap + label |
| time text | 57 / 64 | 45 / 52 |
| label | none in the file | 12 / 16 / 0.4 beneath |
| selected | primary-container fill | + a 2 dp inset primary ring, + a drawn caret (#183) |

**These are text entry, so they are real inputs.** Each renders an `<input>` with a `<label>` pointing
at it — visible for `input`, visually hidden for `display`, because the file draws no label there and an
unlabelled number field is unusable. The accepted format is announced through `aria-describedby`
**before** anything is wrong; an invalid entry sets `aria-invalid` and names the problem in text, never
colour alone (#147).

**#183** the file's 2 × 42 caret rectangle is not reproduced — the browser's caret is the caret.
**#184** the DOM marker is `data-m3-active`, not `data-m3-selected`: a textbox has no `aria-selected`.

**Focus:** the file's indicator sits 2 dp OUTSIDE the box, so it is measured against the surface — the
one case so far where a single `secondary` ring is correct without following the fill (#181). 5.85 /
5.85 / 14.46 / 16.46 : 1 across the four modes.

Proof: `../../proof/datepicker/timefield-{light,dark,lighthc,darkhc}.png` — 4/4 mounted, **14 checks
each red AND discriminating (I7 + I8)**, in all four modes. Figma + Code Connect QUEUED.

## Date & time pickers — building block 7 of 9, the last: hour line · 24 of 24

`M3HourLine.jsx`. Kit set `.Building Blocks/hour-line`, nodes 52949:28219…, `Line-angle` = 1…24.

**#185 — the 24 angles are two rings, not 24 directions.** Angles 1–12 carry a 104 dp bar and 13–24 carry
74.303 dp: the 12-hour ring plus the inner 24-hour ring, at the same twelve directions. Dividing 360 / 24
would have pointed the hand between the numbers on every position.

**Measured vs derived, stated plainly:**

| | |
|---|---|
| measured | angle 1 (104 dp, −60°) · angle 2 (104, −30°) · angle 7 (104, +120°) · angle 13 (74.303, −61.06°) |
| derived | step = **30°**, so direction(n) = −60° + ((n−1) mod 12) × 30°. The other twenty are DERIVED from that step, not measured |

**#186** angle 13's stored matrix reads −61.06°; −60° is used, because a 1° kink in one of twelve identical
spokes is stored precision rather than intent. **#187** the per-angle matrices are rotate-and-reflect plus
a frame-specific translation and cannot be transcribed — one bar rotated about the dial centre replaces
them, with `transform-origin` at the dial end (check G6).

**Presentational by design.** The selected hour is conveyed by the selected hour cell; the line only
points at it. So `aria-hidden`, `role="presentation"`, no name, not focusable — and **F1 / F2 do not
apply**. The board says so in a panel and backs it with an affirmative check (A4: nothing in the subtree
is focusable, canary = a line with a tab stop and a button inside). A missing check and a check that says
"not applicable, here is the proof" are not the same thing.

Proof: `../../proof/datepicker/hourline-{light,dark,lighthc,darkhc}.png` — 24/24 mounted, **11 checks each
red AND discriminating (I7 + I8)**, in all four modes. Figma + Code Connect QUEUED.

### Date & time picker building blocks: complete

calendar cell 22 · hour 6 · year 9 · menu button 5 · period selector 12 · time fields 4 · hour line 24 =
**82 of 82**. The five composed pickers (modal / input / docked date, dial / keyboard time) come next and
consume these.

## Date & time pickers — composed picker 1 of 5: modal date picker · 3 of 3

`M3ModalDatePicker.jsx`. Kit set nodes 51954:18137 (Day) / 18216 (Year) / 18254 (Full-screen range).
**The first composed component: it wires blocks already proven and redraws nothing.**

Composes `M3CalendarMonth` / `M3CalendarCell`, `M3YearCell`, `M3MenuButton`, `M3Button`,
`M3IconButton` — each proven at 100% on its own board, so this board checks the SEAMS instead of
re-testing their internals.

**Geometry (measured):** frame 360 × 524 (Day), radius 28, surface-container-high · header 120 with a
1 dp outline-variant divider, padding 16 / 12 / 12 / 24 · "Select date" 12 / 16 / 0.1 weight 500 · the
date headline 32 / 40, 36 dp below the label.

**#188** only Day is pinned to 524; Year is content-sized and the range fills its host.
**#189** a six-week month overflows the file's own 524 dp frame, so the body scrolls — the proof shows
the scrollbar rather than hiding it. The frame assumes five weeks; August 2026 has six.
**#190** a second Day/Year/Range trio (51954:18568 / 18662 / 18554) sits beside this set — the fourth
look-alike collision on this page.

**Composition contracts, none of which a block can assert alone:** `role="dialog"` + `aria-modal`,
labelled by an element that exists, a **real focus trap** (Tab from the last stop lands on the first,
Shift+Tab wraps back, focus never leaves — verified by dispatching the keys with a real focusable
button outside to escape to), Escape reaching the cancel path, exactly one view mounted at a time with
`aria-expanded` tracking it, and both a cancel and a confirm.

Proof: `../../proof/datepicker/modal-{light,dark,lighthc,darkhc}.png` — 3/3 mounted, **13 checks each
red AND discriminating (I7 + I8)**, focus trap exercised. Figma + Code Connect QUEUED.

## Date & time pickers — composed picker 2 of 5: input date picker · 2 of 2

`M3InputDatePicker.jsx` + `M3DateTextField.jsx`. Kit set nodes 51954:18541 (Single input) /
18554 (Range). The KEYBOARD-ENTRY picker: a dialog with a text field where the calendar goes.

**#191 — the node ids are a trap.** Five `Type=` symbols sit in one unbroken run (18541 Single input,
18554 Range, 18568 Day, 18648 Month, 18662 Year) and read as one five-variant set. They are two
components. The first two are 328 × 278 with a 28 dp corner; the last three are 360 × 551 around a
360 × 460 card with a 16 dp corner — the DOCKED picker, composed picker 3, target 3. Contiguous ids
and a shared axis name are not evidence of one set. Frame geometry is. Fourth look-alike after #172,
#182 and the AM/PM pair, and the first where node ordering was the misleading signal.

### Measured, exact

| Part | Value |
|---|---|
| frame | 328 × 278 (a MINIMUM per #189) · radius 28 · surface-container-high |
| header | 128 tall · **1 dp outline-variant on all four sides** · padding 16 / 12 / 8 / 24 · gap 36 |
| headline row | 48 tall · gap **8** single, **1** range · headline 32 / 40 on-surface · trailing 52 × 48 Today button |
| date row | 90 tall · padding 18 / 24 / 16 / 24 · single column gap 10 (one field) · range row gap 12 (two fields, start focused / end enabled) |
| actions | 60 tall · padding 4 / 12 / 8 / 12 · Clear 95 × 48 (ships HIDDEN) · Cancel 76 × 48 · OK 51 × 48, gap 8 |

The range's headline gap of **1** is the file's value, not a rounding of 0 — and not a copy of the
single's 8.

### Semantics

A dialog like the modal picker, but its content is a FORM: real `input`s with associated `label`s, the
accepted format announced through `aria-describedby` **before** anything goes wrong rather than after,
and errors carried by `aria-invalid` + supporting text rather than colour (#147). The range's two
fields are bound into one named group so "Date" and "End date" are not announced as unrelated boxes.

### #192 — the field's scope, stated plainly

`M3DateTextField` is **not** the Text fields family. That family is its own large set and is not built.
What is transcribed is exactly the two bodies this picker instances —
`StyleOutlinedStateEnabledText5` (inset 1 dp `outline`) and `StyleOutlinedStateFocusedText6`
(inset 3 dp `primary`) — named for its function rather than as a generic text field. It must be
reconciled against the Text fields family when that lands, and most likely replaced.

One judgement call inside it: at rest the outline is the file's inset box-shadow ring; when focused,
that ring **is** the focus indicator (M3 adds no second one), so it is drawn as a marked overlay
instead. One ring either way — but a box-shadow is invisible to the focus check, and the field would
otherwise have read as having no indicator at all.

### Status

| Step | Status |
|---|---|
| Code — 2 of 2 | **DONE** |
| Both complete audits + I7/I8 + F1/F2, four modes | **DONE** — 26/26 live · 11/11 undeclared sweeps · I7 26/26 · I8 26/26 |
| Render proof | **DONE** — `../../proof/datepicker/inputdate-{light,dark,lighthc,darkhc}.png` |
| Figma + Code Connect | **QUEUED** — `../../code-connect/M3InputDatePicker.md` |

## Date & time pickers — composed picker 3 of 5: docked date picker · 3 of 3

`M3DockedDatePicker.jsx`. Kit set nodes 51954:18568 (Day) / 18648 (Month) / 18662 (Year) — the
desktop picker, and the set #191 separated out of the run that also holds the input picker.

### Measured, exact

| Part | Value |
|---|---|
| outer | 360 × 551 (a MINIMUM per #189) · field at top 8 (312 × 56) · card at top 91 |
| card | 360 × 460 · radius **16** (the input picker's is 28 — that is the tell) · surface-container-high |
| day selection row | 64 tall, space-between: month group 160 × 48 and year group 167 × 48, each chevron 48 · menu · chevron |
| month/year selection row | 360 × 64 · 1 dp outline-variant on all four sides · padding 0 / 48 · month label 66 × 44 · year menu 71 × 40 |
| day body | calendar grid 360 × 340, padding 0 / 12 / 4 / 12 |
| month/year body | list container 360 × 336, scrolling |
| actions | 56 tall · padding 4 / 12 · Clear 66 × 48 (ships hidden) · Cancel 76 × 48 · OK 51 × 48 |

### Three findings

- **#193 — the list row is DERIVED, not measured.** No row node was read. The file gives the list as
  360 × **576** for twelve months, so a row is 576 / 12 = **48**, corroborated by the list's **−192**
  scroll offset being exactly four rows. Stated as derived so nobody later cites it as measured.
- **#194 — `Type=Year` is a list here and a 3-column grid in the modal picker.** Same axis name, same
  page, different structure. `M3YearCell` is deliberately not reused: its 88 × 52 cell is grid
  furniture and would misrepresent a list row.
- **#195 — the year view's month control is drawn at 38% opacity.** Rendered as a genuinely disabled
  button so it is announced, not merely dimmed. An opacity is invisible to assistive tech (#164).

### #189 inverts here

These lists are *supposed* to scroll, so the scroll container carries `data-m3-scroller` and G6 exempts
it — while still catching any container forced to scroll or silently clip by a cap, which is the defect
#189 actually names. G6's canary is an **unmarked** scroller.

### Status

| Step | Status |
|---|---|
| Code — 3 of 3 | **DONE** |
| Both audits + C1–C11 sweeps + I7/I8 + F1/F2, four modes | **DONE** — 27/27 live · 11/11 sweeps · I7 27/27 · I8 27/27 |
| Render proof | **DONE** — `../../proof/datepicker/docked-{light,dark,lighthc,darkhc}.png` |
| Figma + Code Connect | **QUEUED** — `../../code-connect/M3DockedDatePicker.md` |
| **#196 RESOLVED** | `DATE_FIELD_MEASURED` now derives from `TEXTFIELD_MEASURED` (2026-08-16); the adapter keeps only what the family doesn't model (notch surface, date placeholder, fluid width) |

## Date & time pickers — composed picker 4 of 5: dial time picker · 4 of 4

`M3DialTimePicker.jsx`. Kit set nodes 52949:27917 (12h vertical) / 27985 (12h horizontal) and the two
24-hour bodies. Format 12/24 × Orientation vertical/horizontal.

### Measured, exact

| Part | Value |
|---|---|
| vertical shell | 328 × 520 · radius 28 · surface-container-high · column, gap 20, centred |
| horizontal shell | 572 × 384 · same radius and fill |
| header | 40 tall · padding 24 · "Select time" 12 / 16 tracking 0.5 weight 500 |
| vertical body | column, gap 36, padding 0 / 24 — the 80 dp input row, then the 256 dp dial |
| horizontal body | row, gap 52, centred — a 216 dp input column (gap 16, padding 72 / 0 / 50 / 0) beside the dial |
| inputs | hour 96 × 80 · separator ":" at 57 / 64 · minute 96 × 80 |
| period selector | vertical 52 × 80 beside the inputs · horizontal 216 below them · **12-hour only** |
| actions | 68 tall · keyboard button 48 × 48 · Cancel 76 × 48 · OK 51 × 48 |

### Three composition rulings

- **#197 — the input pair is a radiogroup, not two text boxes.** Exactly one field is armed and the
  dial edits that one. The keyboard button swaps to the *input* time picker, which is the pair of real
  text boxes — that distinction is the button's whole purpose.
- **#198 — the dial is a listbox of hours and the hand is presentational.** `M3HourLine` already ships
  `aria-hidden` + `role="presentation"` (#185): the selected cell conveys the hour, the hand points.
  Cell positions come from the hour line's own angle table, so the two cannot drift apart.
- **#199 — no period selector in the 24-hour bodies.** Absent, not hidden, and correct.

### #202 — the defect that 30 passing checks missed

The whole clock face was rotated a quarter turn: hour 3 at the top, 12 at the left. `hourLineDegrees`
is the hour line's own table and `hourLineDegrees(3)` is **0°** — LineAngle 3 points north — so reading
the angle INDEX as the hour number rotated everything by −90°. The bearing now comes from the HOUR
(30° each, 12 at the top) and the hand's index is looked up by matching bearing, so the two numbering
schemes never have to agree. **G9** checks 12 top, 3 right, 6 bottom, 9 left.

Ring radii are the file's **102 / 74** (measured from `BuildingBlocksClockFace24`), not the hand's
104 / 74.303 — the hand deliberately reaches past the cell it points at (#203).

### #200 — the defect that 28 passing checks missed

Every hour cell rendered the default `00` (the prop is `value`, not `hour`), in all four modes, while
geometry, semantics, focus and 28/28 discriminating canaries were green. **A check that counts nodes
says nothing about what those nodes say.** G8 now requires distinct, non-empty hour values.

### Status

| Step | Status |
|---|---|
| Code — 4 of 4 | **DONE** |
| Both audits + C1–C11 + I7/I8 + F1/F2, four modes | **DONE** — 31/31 live · 12/12 sweeps · I7 31/31 · I8 31/31 |
| Render proof | **DONE** — `../../proof/datepicker/dial-{light,dark,lighthc,darkhc}.png` |
| Figma + Code Connect | **QUEUED** — `../../code-connect/M3DialTimePicker.md` |

## Date & time pickers — composed picker 5 of 5: input time picker · 2 of 2 · **CLOSES THE FAMILY**

`M3InputTimePicker.jsx`. Kit set nodes 52949:28054 (12 hour) and the 24-hour body.

### Measured, exact

| Part | Value |
|---|---|
| 12-hour shell | 328 × 243 · radius 28 · surface-container-high · column, gap 20 |
| 24-hour shell | **264** × 243 — narrower because the period selector is gone, not padded (#199) |
| header | 40 tall · padding 24 · "Enter time" 12 / 16 tracking 0.5 weight 500 |
| body | column, gap 10, centred — one 95 dp input row, padding 0 / 24, gap 12 |
| fields | hour and minute each 96 × 95, inner box 72 tall at radius 8, digits 45 dp, label beneath |
| period selector | **52 × 72** — the dial's is 52 × 80 (#206) |
| actions | 68 tall · a 48 × 48 button back to the DIAL · Cancel 76 × 48 · OK 51 × 48 |

### #197's other half

The dial's hour and minute cells are a radiogroup the dial edits — explicitly not typed into. **This**
is the text-entry path: real inputs with associated labels, an announced range, and errors carried by
`aria-invalid` plus supporting text (#147). The corner button swaps between the two pickers, and that
swap is the whole reason both exist — which is why A4 asserts these fields are genuinely editable.

### Status

| Step | Status |
|---|---|
| Code — 2 of 2 | **DONE** |
| Both audits + C1–C12 + I7/I8 + F1/F2, four modes | **DONE** — 26/26 live · 12/12 sweeps · I7 26/26 · I8 26/26 |
| Render proof | **DONE** — `../../proof/datepicker/inputtime-{light,dark,lighthc,darkhc}.png` |
| Figma + Code Connect | **QUEUED** — `../../code-connect/M3InputTimePicker.md` |
| **#196 RESOLVED** | date field folded onto `TEXTFIELD_MEASURED`; `M3TimeField` RULED a picker building block (52949:*, not a Text-fields body) — it does not fold |

## Switch · 20 of 20

`M3Switch.jsx`. One set at 54446:25290–25413 — `Selected` ×2 × `State` ×5 × `Icon` ×2.

### Measured, exact

| Part | Value |
|---|---|
| track | 52 × 32, radius 100 |
| target | **48** — the native one (#112); no padded hit area is added because none is needed |
| state layer | 40, centred on the handle so it travels with it |
| selected | 24 dp `on-primary` handle on a `primary` track |
| unselected | 16 dp `outline` handle on `surface-container-highest` + a 2 dp inset outline |
| icon variant | **24 dp handle in BOTH selections**, 16 dp glyph |

**Handle size is an axis of `icon`, not of `selected`.** Reading it as a selection cue would render the
unselected icon switch at 16 dp, which it is not. G3's canary does exactly that.

### #215 — plain transcription, no remap

#111 recorded the kit painting the selected track Google Blue `#0B57D0`. It does not: this set paints
`rgb(103,80,164)` = **primary**, and `#0B57D0` appears nowhere in `/Switch`. The blue lives in
`EntSwitch` under `components/m3` — a different theme's extraction, which is reference-layer,
regenerates and does not ship (#126 / #43). Mapping the track to `primary` here is a straight
transcription; presenting it as a reviewed blue→purple remap would be a false provenance claim (#178).

### Semantics

`role="switch"` with `aria-checked` — not a checkbox, not a button. A `<button>` so Space and Enter
operate it, and any label bound with a real `<label htmlFor>` rather than sitting beside it. **That
binding is the point**: words adjacent to a control are not a label, which is the `EntSwitch`
accessibility defect this component exists not to repeat. A4 asserts it; its canary strips the
`htmlFor`.

### Status

| Step | Status |
|---|---|
| Code — 20 of 20 | **DONE** |
| #217 focus ring | **FIXED** — wraps the track at 56 × 36, not the 48 dp box; G7 asserts track + 4 |
| Both audits + C1–C12 + I7/I8 + F1/F2 + G6–G9 + V1, four modes | **DONE** — 26/26 live · 12/12 sweeps · I7 26/26 · I8 26/26 |
| Render proof | **DONE** — `../../proof/switch/switch-{light,dark,lighthc,darkhc}.png` |
| Figma + Code Connect | **QUEUED** — `../../code-connect/M3Switch.md` |

## M3Slider — STANDARD set PROVEN 2026-08-16 (Sliders set 1 of 3)

The complete 120: Orientation ×2 × Size ×5 (track 16/24/40/56/96) × State ×4 × Value 0/50/100.
Main axis 354, cross max(44, track+12); active primary r16/2, inactive secondary-container,
handle 4×44 (2 when pressed — the file's own receipt); disabled on-surface .38/.12; stops ship
hidden. LIVE pointer drag + keyboard stepping on the motion tokens; pinned specimens never move.
Centered + Range sliders follow as their own runs. Proof: \`../../proof/sliders/slider-*.html\`.

## Sliders — three sets, two built

The kit's Sliders page is **three section frames**, not one component set (421 symbols in
`/Sliders`). Each is its own component here.

| Set | Component | Symbols | Status |
|---|---|---|---|
| Standard | `M3Slider` | **120** (58008:10357…10974) | BUILT · proof `proof/sliders/slider-*` |
| Centered | `M3CenteredSlider` | **120** (58008:10980…11803) | BUILT · proof `proof/sliders/centered-*` |
| Range | `M3RangeSlider` | **60** (58008:11811…12347, horizontal only) | BUILT · proof `proof/sliders/range-*` |

Shared receipts (file-read, both sets): main axis **354 in both orientations** · track thickness
**16 / 24 / 40 / 56 / 96** by size · container cross `max(44, track + 12)` · handle **4 × 44 r2**,
**narrowing to 2 while pressed** · gap **6** either side of the handle · outer corners r16, inner r2 ·
`primary` active / `secondary-container` inactive · hovered renders as enabled (the kit's own
symbols) · disabled inks `on-surface` at .38 active / .12 inactive.

**The end stop indicator (#289).** A 4 dp `on-secondary-container` dot sits at the OUTER end of
every inactive track — read from the kit's render, not the file tree, where the `Stops` block ships
hidden. The active side never carries one.

**What makes the centered set different.** The active segment grows from the **mid-point**: value 0
draws no active track at all, negative values fill leftward/downward to the centre and positive
values rightward/upward, so both of the active track's ends are inner corners (r2) and the centre
boundary carries a **4 dp gap**. Pressed — and live dragging — raise the kit's **Value indicator**:
min 48 × 44, radius 1000, `inverse-surface` with a 14/20 w500 `inverse-on-surface` label, centred on
the handle and clear of it by 4. Its default range is the centred **−100…100 with 0 at the middle**.

```jsx
<M3CenteredSlider size="large" value={-25} onChange={setBalance} ariaLabel="Balance" />
```

**Range set specifics.** Horizontal only (the file defines no vertical band). Two handles with the
active band between them; value 0 is an EMPTY pair flanking the kit's centred Track dot (4 dp
`primary` at the mid-point). Pressed pins the OUTER handle — it narrows to 2 and raises the Value
indicator. #290: the ±50 pinned specimens follow the file's non-linear handle placement (76/274,
not 88.5/265.5); the live slider maps −100…100 linearly and grabs the nearest handle on
pointer-down.

```jsx
<M3RangeSlider size="medium" lo={-30} hi={40} onChange={(lo, hi) => setRange([lo, hi])} ariaLabel="Price range" />
```
