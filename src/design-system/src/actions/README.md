# Actions

M3 Actions. Target **2,863 variants** across 10 leaves — the largest family in the system, built one
leaf per run, and any leaf over ~250 split into announced sub-runs. Never silently capped.

| # | Leaf | Target | Status |
|---|---|---|---|
| **1** | **Common buttons** (filled / tonal / elevated / outlined / text) | **250** | **BUILT — 250/250** · `M3Button.jsx` · proof `../../proof/button/` · figma + connect QUEUED |
| **2a** | **Toggle buttons — filled + tonal** | **200** | **BUILT — 200/200** · `M3ToggleButton.jsx` · proof `../../proof/toggle/` · figma + connect QUEUED |
| 2b | Toggle buttons — elevated + outlined | 200 | queued — announced split, not a cap |
| **3** | **Icon buttons** | **600** | **BUILT — 600/600** · `M3IconButton.jsx` · 3a filled+standard, 3b outlined+tonal · proof `../../proof/iconbutton/` · figma + connect QUEUED |
| **4** | **Icon button togglable** | **1,200** | **BUILT — 1,200/1,200** · `M3IconButtonToggle.jsx` · 4a–4d · proof `../../proof/icontoggle/` · figma + connect QUEUED |
| **5** | **FAB** | **72** | **BUILT — 72/72** · `M3Fab.jsx` · proof `../../proof/fab/` · figma + connect QUEUED |
| **6** | **Extended FAB** | **72** | **BUILT — 72/72** · `M3ExtendedFab.jsx` · proof `../../proof/extfab/` · figma + connect QUEUED |
| **7** | **FAB menu** | **3** | **BUILT — 3/3** · `M3FabMenu.jsx` · proof `../../proof/fabmenu/` · figma + connect QUEUED |
| **8** | **Segmented button** | **16** | **BUILT — 16/16** · `M3SegmentedButton.jsx` · proof `../../proof/segmented/` · figma + connect QUEUED |
| **9** | **Split button** | **180** | **BUILT — 180/180** · `M3SplitButton.jsx` · proof `../../proof/split/` · figma + connect QUEUED |
| **10** | **Button groups** | **70** | **BUILT — 70/70** · `M3ButtonGroup` (60) + `M3ConnectedButtonGroup` (10) · proof `../../proof/group/` · figma + connect QUEUED |
| — | All buttons | overview | **written LAST**, like the components overview |

Legacy `Button` (first generation) is **not** rebuilt here — ruling #43: `@deprecated → Button3`,
kept, untokenized, excluded from sweeps.

## Leaf 1 — Common buttons · 250 of 250

`M3Button.jsx` covers all five kit sets (`Button3`, `ButtonTonal`, `ButtonElevated`, `ButtonOutline`,
`ButtonText`) in one component, because they differ only in colour roles: the size ladder, the shape
morph and the five states are identical across all five (measured — `buttons.md`).

`variant` × `size` × `shape` × `state` = 5 × 5 × 2 × 5 = **250**.

### The measured ladder

| Size | Height | Padding v/h | Label | Round | Square | Pressed |
|---|---|---|---|---|---|---|
| XS | **48** | 6 / 12 | labelLarge 14 | pill | 12 | **8** |
| SM | **48** | 10 / 16 | labelLarge 14 | pill | 12 | **8** |
| MD | content | 16 / 24 | titleMedium 16 | pill | 16 | **12** |
| LG | content | 32 / 48 | headlineSmall 24 | pill | 28 | **16** |
| XL | content | 48 / 64 | headlineLarge 32 | pill | 28 | **16** |

Icon slot 40 dp at every size. Label sizes resolve to typescale roles, radii to shape tokens.

### Rulings applied

- **#43** legacy `Button` not rebuilt, not tokenized. This is the Expressive generation.
- **#44** XS and SM are 48 dp — no padded hit area needed anywhere in this ladder.
- **#45** MD / LG / XL set **no height**; padding + line height size them (same class as #37).
- **#46** round and square share **one pressed radius per size** — the Expressive morph. The kit's 50
  keys collapse to 45 bodies and the 5 shared ones are exactly the pressed pairs. `morph={false}`
  turns it off per surface class, never globally.
- **#47** square radius stops growing at LG (LG and XL both 28); round is a pill at every size.
- **#51** one canonical prop name per axis — `variant`, `size`, `shape`, `state`. The kit ships this
  same axis as `style2` / `configuration` / `color` / `style2`; those extractor artifacts are not
  reproduced.
- **#52** no single-value unions, no "N plus four booleans". Every axis is a real union.
- Noted for **leaf 5**: FAB takes six colours × size and has **no disabled state** (#55) — correct by
  design, not an omission. If the action is unavailable, remove or explain it.

### Beyond the rulings

`BUTTON_MEASURED` holds the kit's only two off-scale paddings (XS 6, SM 10). Everything else is a
token. One judgement call worth flagging: the **elevated** treatment's only separator is its shadow,
and the theme flattens every shadow in high contrast — so in HC it takes a hairline `outline` instead.
Same reasoning as #60 for outlined cards.

## Leaf 2a — Toggle buttons, filled + tonal · 200 of 200

`M3ToggleButton.jsx`. `generation` × `size` × `shape` × `state` × `selected` = 2 × 5 × 2 × 5 × 2 = **200**.
The kit's four toggle sets were confirmed present in the mounted .fig (`/Buttons/Buttons/`:
`ToggleButton`, `ToggleButtonTonal`, `ToggleButtonElevated`, `ToggleButtonOutline`) — 100 each, 400
total — so 2b adds elevated + outlined. `ToggleButtonTonal`, `ToggleButtonElevated` and
`ToggleButtonOutline` were materialized into `components/m3/` this run to read their roles from the
file rather than assume them.

### Colour roles, measured not assumed

| Generation | Unselected | Selected |
|---|---|---|
| filled | `surface-container` / `on-surface-variant` | `primary` / `on-primary` |
| tonal | `secondary-container` / `on-secondary-container` | `secondary` / `on-secondary` |

Grepped from the materialized sets: `ToggleButton.jsx` carries only surface-container and primary
fills; `ToggleButtonTonal.jsx` only secondary-container and secondary. Ink is each container's paired
`on-` role.

### One finding worth recording

**Selection does not flip the shape in this kit.** Expressive is often described as morphing shape on
selection, but both the selected and unselected variant groups contain pill *and* square radii — so
`shape` alone sets the resting geometry and only the press morph changes it. The ladder, the morph
radii (#46) and the 48 dp floor (#44) are shared with leaf 1 via the exported `buttonLadder(theme)`,
so no number is restated.

Selection is carried by container **and** the kit's separate selected glyph (`Stars` → `StarsFilled`),
never by colour alone, and `aria-pressed` carries it to assistive technology.

Neither generation here is shadow-separated, so the standing HC-hairline rule is a no-op for 2a; it
binds `elevated` in 2b.

### Status

| Step | Status |
|---|---|
| Leaf 1 code — 250 of 250 | **DONE** |
| Leaf 2a code — 200 of 200 | **DONE** |
| Leaf 2a render proof — 4 modes × 200 | **DONE** — `library/proof/toggle/{01..17}-{light,dark,lighthc,darkhc}.png` |
| Render proof — 4 modes × 250, one mode per page load | **DONE** — `library/proof/button/{01..15}-{light,dark,lighthc,darkhc}.png` |
| Zero-literal grep | **DONE** |
| Figma + Code Connect | **QUEUED** — `../../code-connect/M3Button.md` |

## Leaf 2 — Toggle buttons · 400 of 400 (2a 200 + 2b 200)

One component, four generations: `generation` × `size` × `shape` × `state` × `selected` =
4 × 5 × 2 × 5 × 2 = **400**. The size ladder comes from `buttonLadder()` in `M3Button.jsx` — the
numbers are stated once for the whole family, not restated per generation.

### Measured colour roles

| Generation | Unselected | Selected |
|---|---|---|
| filled | `surface-container` / on-surface-variant | `primary` / `on-primary` |
| tonal | `secondary-container` / on-secondary-container | `secondary` / `on-secondary` |
| elevated | `surface-container-low` / **primary ink**, level-1 shadow | `primary` / `on-primary`, shadow kept |
| outlined | transparent + **1 dp `outline`** / on-surface | **`inverse-surface`** / `inverse-on-surface` |

Two findings from 2b, both logged: **#131** — the outlined generation has *no stroke anywhere in the
extraction* (100/100 variants), so the unselected state would render as a bare label; the 1 dp
outline is reconstructed from the role. **#132** — outlined's selected state *inverts* rather than
colouring; file and spec agree, recorded because it reads as a bug.

### Elevated and the standing HC rule

Elevated is the only shadow-separated generation: level 1 at rest, level 2 on hover, flat when
disabled. The theme zeroes every shadow in high contrast, so it falls back to a 1 dp `outline`
hairline — the owner's standing rule, same as #39 (app bar), #60 (card) and `M3Button`'s elevated
treatment. Visible in `proof/toggle/2b-lighthc.png` and `2b-darkhc.png`.

### Selection is never colour alone — and it inverts the shape (#150)

`aria-pressed` carries state programmatically; the kit's separate selected glyph (`StarsFilled`)
carries it visually alongside the container change. **And selection inverts the corner:** `shape`
names the *unselected* resting shape, so a `round` toggle is a pill when off and the square step
when on. Both variant groups contain pill and square radii precisely because selecting swaps them —
an earlier note here read that fact backwards and concluded shape was independent. It is not, and it
is load-bearing: disabled collapses both fills to the same neutral, so the corner is the only cue
left. Pressed pairs share one radius by design (kit: r=8 at xs).

## Leaf 3 — Icon buttons · 600 of 600 (3a 300 + 3b 300)

`generation` × `size` × `shape` × `width` × `state` = 4 × 5 × 2 × 3 × 5 = **600**, built as 3a
(filled + standard) then 3b (outlined + tonal).

### The width axis is real (#34.7) — and it never touches the target

Unique to this leaf. Measured from all 150 variant keys of `IconButtonStandard.jsx`:

| Size | Visual height | Glyph | narrow | default | wide | Target box | Square r | Pressed r |
|---|---|---|---|---|---|---|---|---|
| XS | 32 | 20 | **28** | 32 | 40 | **48** | 12 | 8 |
| SM | 40 | 24 | **32** | 40 | 52 | **48** | 12 | 8 |
| MD | 56 | 24 | 48 | 56 | 72 | 56 | 16 | 12 |
| LG | 96 | 32 | 64 | 96 | 128 | 96 | 28 | 16 |
| XL | 136 | 40 | 104 | 136 | 184 | 136 | 28 | 16 |

The component renders **two nested boxes**: a target box that is never smaller than 48 dp, and the
visual container the width axis changes. So an XS narrow icon button is 28 dp of paint inside 48 dp
of hit area — which is what makes the doc's warning ("narrow reduces width — verify the target")
safe here rather than a hazard. The proof board measures every mounted button's real rect and prints
a pass/fail badge; all four modes read **every mounted button measures ≥ 48 × 48 dp**.

### Colour roles, measured

| Generation | Container | Ink | Stroke |
|---|---|---|---|
| filled | `primary` | `on-primary` | — |
| standard | none (state layer only) | `on-surface-variant` | — |
| outlined | none | `on-surface-variant` | **1 px xs–md, 2 px lg–xl** |
| tonal | `secondary-container` | `on-secondary-container` | — |

**No generation in this leaf is shadow-separated, so the standing HC-hairline rule does not apply** —
outlined already carries a real stroke, tonal is a fill. Recorded so the absence reads as a decision.

**The outlined stroke role is changed on purpose (#133).** The kit strokes with `outline-variant`,
the same 1.62:1 role ruling #60 rejected for outlined cards; this component strokes with `outline`
and keeps the kit's measured widths. The deviation is a **no-op in both HC schemes**, where the two
roles collapse to one value — it only changes light and dark. The stroke is drawn as an inset shadow,
as the kit does: a border would change the box and shift the glyph off centre at the 2 px sizes.

### Rulings

#44 the 48 dp floor, here as the target box · #46 one pressed radius per size shared by both shapes,
**identical to common buttons** (8/8/12/16/16) · #47 square stops at 28 · #51 the kit's `type` axis
is `shape` here, matching every other button leaf · #52 every axis a real union.

`label` becomes both `aria-label` and the tooltip, and falls back to the icon name so an unlabelled
icon button is never silently unnamed.

## Leaf 4a — Icon button togglable, filled · 300 of 300

`size` × `shape` × `width` × `state` × `selected` = 5 × 2 × 3 × 5 × 2 = **300**, one generation.
Leaf 4 is the largest in the system at 1,200 and splits 4 × 300 by generation: **4a filled** ·
4b standard · 4c outline · 4d tonal.

`M3IconButtonToggle` **imports `ICON_BUTTON_LADDER`** from `M3IconButton.jsx` rather than restating
it — and the kit confirms they are the same ladder (`IconButtonTogglable` measures 48/28/32 at XS,
64 × 96 at LG narrow, 104 × 136 at XL narrow, identical to the non-togglable set). The nested 48 dp
target box comes along with it: the selection axis does not change the geometry.

### Measured roles

| Selection | Container | Ink |
|---|---|---|
| `false` | `surface-container` | `on-surface-variant` |
| `true` | `primary` | `on-primary` |
| disabled (either) | on-surface @ container opacity | on-surface @ content opacity |

**The unselected state is not the standard icon button.** It carries a real `surface-container` fill
— a neutral container reading "togglable, currently off" — where `M3IconButton generation="standard"`
has no container at all. File and M3 agree; they are different components on purpose.

### Selection is never colour alone

`aria-pressed` carries it programmatically; the kit's paired glyphs (`Stars` → `StarsFilled`) carry
it visually. This matters most in high contrast: in darkHc the theme resolves `primary` and
`on-surface-variant` to the same near-white, so hue distinguishes nothing — the container fill and
the glyph's fill axis do all the work. Neither state is shadow-separated, so the standing HC-hairline
rule does not apply.

## Leaf 4b — Icon button togglable, standard · 300 of 300

The `standard` togglable set **was missing from the original extraction** (#134): `components/m3/`
carried three togglable families, which made leaf 4's target of 1,200 look like an over-count. The
.fig has four; the set was materialized in this run and built. **1,200 stands.**

### Standard is ink-only

| Selection | Container | Ink |
|---|---|---|
| `false` | **none** | `on-surface-variant` |
| `true` | **none** | `primary` |
| disabled | none | on-surface @ content opacity |

Neither state has a container — the state layer is the only fill that ever appears, composed from
the current ink. So selection is carried by ink colour, the glyph's fill axis and `aria-pressed`,
with **no container change to lean on**. That makes the paired glyph load-bearing: in high contrast
`primary` and `on-surface-variant` can resolve to the same near-white, and then the glyph is the
only cue left. Compare 4a filled, where the container does most of the work.

Geometry, target box and press morph are unchanged — same imported `ICON_BUTTON_LADDER`.

## Leaf 4c — Icon button togglable, outline · 300 of 300

Target **verified against the .fig before building**, per the owner's ruling after #134: the kit's
own family list gives 5 sizes × 4 emphases × 2 selections × 5 states, and the outer set adds
type × width — 300 per generation. The extraction agrees. No change to log.

| Selection | Container | Ink | Stroke |
|---|---|---|---|
| `false` | none | `on-surface-variant` | **1 px XS–MD, 2 px LG–XL** on `outline` (#133) |
| `true` | **`inverse-surface`** | `inverse-on-surface` | **none** — the fill has taken its job |

Selection **inverts** rather than colouring — the same pattern as the outlined toggle button (#132),
and the stroke disappearing is part of it, not an omission. The kit strokes with `outline-variant`
(1.62:1); this strokes with `outline` per ruling #60, keeping the measured widths.

## Leaf 4d — Icon button togglable, tonal · 300 of 300 · **leaf 4 complete**

Target verified against the .fig first (ruling 2); both sources agree on 300. Measured: off
`secondary-container` / `on-secondary-container` → on `secondary` / `on-secondary`.

### The four generations do four different things on selection

| Generation | What selection changes |
|---|---|
| filled | **deepens** — `surface-container` → `primary` |
| standard | **ink only** — no container in either state |
| outline | **inverts** — → `inverse-surface`, and the stroke is dropped |
| tonal | **deepens within one family** — `secondary-container` → `secondary` |

There is no shared "selected" rule to factor out: a mixin built from any one of these would be wrong
for the other three. This is why `toggleRoles()` is a per-generation map rather than a transform.

## Leaf 5 — FAB · 72 of 72

**Target verified against the .fig first, and it disagreed with the extraction.** `components/m3/
FAB.jsx` carries 16 variants on an older axis set (`style2` including a `surface` colour, no size
axis); the .fig's shipping frame has `Size` × `Color` × `State` = 3 × 6 × 4 = **72** with no
`surface`. Same trap as #43 — logged as **#136**. This component follows the .fig.

| Size | Box | Radius | Glyph |
|---|---|---|---|
| default | 56 | 16 | 24 |
| medium | 80 | 20 | 28 |
| large | 96 | 28 | 36 |

Six colours: `primary` · `secondary` · `tertiary` and their three containers, each a role pair.

### No disabled state (#55)

`M3FabState` is `'enabled' | 'hovered' | 'focused' | 'pressed'` — there is no `disabled` member and
no disabled branch in the component. A FAB is the screen's primary action: if it is unavailable,
remove it or explain why. This is enforced by the type, not by convention.

### The re-theme #49 asked for

The extraction baked all six colours as light-scheme literals, so the FAB looked identical in every
scheme. The proof board prints each role's **runtime** value beside the literal it replaced, per
mode — primary `#6750A4` in light becomes `#FFF9FF` in dark-HC, tertiary-container `#FFD8E4`
becomes `#FFB7CD`. Elevation is level 3 at rest (level 1 when `lowered`), +1 on hover, and the
standing HC rule gives it a 1 dp hairline where shadows flatten.

## Leaf 6 — Extended FAB · 72 of 72

**#137 — the extraction is a superseded generation, exactly as predicted from #136.** 16 variants on
`configuration` (with a `surface` colour, no size axis) versus the .fig frame's
`Size × Color × State` = 72. This component follows the .fig.

| Size | Height | Radius | Glyph | Padding / gap |
|---|---|---|---|---|
| small | 56 | 16 | 24 | 16 / 8 |
| medium | 80 | 20 | 28 | 24 / 12 |
| large | 96 | 28 | 36 | 32 / 16 |

**Width is content-driven** — the kit's measured 104 / 146 / 167 are what its placeholder label
produces, not fixed sizes, so the component sets no width. The label is a text slot and the leading
icon is a boolean; neither is a variant axis, so neither inflates the 72.

Six colours, same role pairs as the FAB. No disabled state (#55) — enforced by the type. Elevation
level 3 at rest, level 1 when `lowered`, +1 on hover, with the standing HC hairline where shadows
flatten.

## Leaf 7 — FAB menu · 3 of 3

Colour is the only real axis: primary / secondary / tertiary container, each pairing
*container* segments with a *base* role FAB.

### #52 — the items array

The kit ships **six fixed segment slots** with the surplus switched off by a visibility boolean, and
pins `Segments=3` as a single-value axis. Reproducing that literally would give one meaningless
axis plus five booleans. `M3FabMenu` takes an `items` array of 3–6 instead:

```jsx
<M3FabMenu color="tertiary-container" items={[
  { label: 'Edit', icon: 'Edit', onClick: … },
  { label: 'Share', icon: 'Share' },
  { label: 'Settings', icon: 'Settings' }
]} />
```

The count is the array length; a segment is data, not a slot. Out-of-range lengths warn rather than
silently clipping. **Segments are content, so the leaf stays 3** — the proof board renders 3, 4, 5
and 6 segment menus from the same component without adding a single variant.

Measured geometry: segment h 56, radius full, padding 24, icon gap 8, label `titleMedium`; FAB
56 × 56 with a 20 dp glyph; 4 between segments, 8 between the menu and the FAB, right-aligned column.
Both the segments and the FAB are shadow-separated, so both take the standing HC hairline.

## Leaf 8 — Segmented button · 16 of 16

`segments`(2–5) × `density`(0 / −1 / −2 / −3). Selection, labels and icons are content.

### #53 — only density 0 is touch-safe, and the proof says so

| Density | Height | 48 dp target |
|---|---|---|
| `0` | 48 | **yes** — the default |
| `-1` | 44 | no — pointer only |
| `-2` | 40 | no — pointer only |
| `-3` | 36 | no — pointer only |

The component keeps the measured heights, defaults to `0`, states the verdict in the type, and
exposes `data-m3-touch-target` at runtime. The render proof measures every mounted segment and shows
three **failing** badges. That failure is the honest result: −1/−2/−3 are for pointer-driven
surfaces, and a proof showing four green badges would be lying.

### #54 — the widths are proportions

207 / 310 / 413 / 516 are 2–5 × ~103. Nothing is pinned: the group is flex, every segment is
`flex: 1 1 0`. The proof mounts a 5-segment control in 320 / 480 / 640 px windows and measures
`scrollWidth` against `clientWidth` — no overflow at any width.

### Two details worth keeping

The kit’s `gap: -1` (overlapping outlines into one hairline) becomes `margin-left: -1px` after the
first segment — CSS has no negative gap, the same translation #38 needed. And the group is a real
`radiogroup`: **one tab stop**, arrow keys move the selection, `aria-checked` per segment, and
selection is container **plus check indicator**, never colour alone.

## Leaf 9 — Split button · 180 of 180

Target **verified against the .fig** (node 57994:15751) before building — the extraction and the file
agree this time, so nothing to log. `size`(5) × `color`(4) × **9 state pairs** = 180.

### The state axis is not a cross-product

The kit ships nine `Leading state` / `Trailing state` combinations, not 5 × 6 = 30:

```
enabled/enabled  enabled/hovered  enabled/focused  enabled/pressed  enabled/selected
hovered/enabled  focused/enabled  pressed/enabled  disabled/disabled
```

Only one half is ever non-enabled at a time, plus the both-disabled pair. `SPLIT_STATE_PAIRS` is
exported so a spec sheet cannot invent a tenth; building 30 would have added 21 variants the design
does not have.

### Measured ladder

| Size | Painted h | Outer r | Inner r | Pad block / start / end | Gap | Icon | Chevron | Trailing w |
|---|---|---|---|---|---|---|---|---|
| XS | 32 (48 row) | 16 | 4 | 10 / 12 / 10 | 4 | 20 | 22 | 48 |
| SM | 40 (48 row) | 20 | 4 | 10 / 16 / 12 | 8 | 24 | 22 | 48 |
| MD | content | 28 | 4 | 16 / 24 / 24 | 8 | 24 | 26 | 56 |
| LG | content | 48 | 8 | 32 / 48 / 48 | 12 | 32 | 38 | 96 |
| XL | content | 68 | 12 | 48 / 64 / 64 | 16 | 40 | 50 | 136 |

Heights are **identical to `ICON_BUTTON_LADDER`**, so it is imported rather than restated; the label
ladder comes from `buttonLadder()`. Inner radii resolve to shape tokens (extraSmall / small / medium);
the outer radius is half the painted height, which is exactly what the .fig draws.

### Two targets, one control

The halves are separate `<button>`s with separate states — that is the component. Each spans the full
row height, so at XS the painted 32 dp container sits inside a 48 dp target (the nested-box pattern
from the icon buttons). Measured live: **360 halves, 0 under 48, smallest exactly 48 × 48.**
`aria-haspopup="menu"` and `aria-expanded` sit on the trailing half only; the group carries
`role="group"`.

### Selection without colour

`trailingState="selected"` flips the chevron **down → up** and holds a resting 10% state layer —
measured, not invented. The kit uses the up glyph for `pressed` too, because pressing the trailing
half is what opens the menu. Colour is never the only cue.

### Rulings applied

- **#133** — the kit strokes outlined with `outline-variant` (1.62:1); role swapped to `outline`,
  widths kept. A no-op in both HC schemes, where the two roles collapse.
- **Standing HC rule** — elevated carries a level-3 shadow, so it takes the 1 dp hairline in HC.
- **#44 / #45** — XS/SM in a 48 dp row; MD/LG/XL pin no height.
- **#51 / #52** — canonical `size` / `color` / `leadingState` / `trailingState`.
- **#138 (new)** — the pill corner is computed as half the height, never a `shape.full` sentinel:
  CSS's radius-overlap rule would scale the 4/8/12 dp inner corners to nothing. Caught at LG/XL in
  the first build of this leaf.

### Library note

`M3IconButton`'s module-local `emphasis()` was renamed `iconEmphasis()`. It collided with
`M3Button`'s function of the same name — harmless until this leaf, which is the first board to load
both files into one scope. No behaviour change.

## Leaf 10 — Button groups · 70 of 70 · **CLOSES BUTTONS AT 2,863**

Two sets, two components. `M3ButtonGroup` (standard, 60) = type × size × color × buttonType.
`M3ConnectedButtonGroup` (connected, 10) = type × size. Verified against the .fig before building;
the extraction's axes and the file agree.

### #52 applied to both

`show5thButton`/`show6thButton`/`show7thButton` and `show3rdSegment`/`show4thSegment`/`show5thSegment`
are gone. Both take `items`. The file itself makes the argument: it ships
`Connected button group/Round/Small/2` and `…/Small/4` as instances of **one** set — count is content.
Ceilings (7 standard, 5 connected) warn rather than truncate, like the badge's 99+ cap.

### Measured geometry

| | xs | sm | md | lg | xl |
|---|---|---|---|---|---|
| Standard gap | **18** | **12** | 8 | 8 | 8 |
| Standard outer pad | 9 | 6 | 0 | 0 | 0 |
| Connected gap | 2 | 2 | 2 | 2 | 2 |
| Connected outer radius | 16 | 20 | 28 | 48 | 68 |

The standard gutter **shrinks as the buttons grow** — counter-intuitive, and correct: small buttons
carry 48 dp targets wider than their paint, so they need real separation; large ones are separated by
their own mass. Outer padding is exactly half the gap at xs/sm (a half-gutter, so groups sit flush in
a toolbar) and zero from md up. The proof measures all five live and prints pass/fail per size.

### Two findings

- **#139 — connected segments are not edge-merged.** All ten bodies carry `gap: 2`. Our own
  `button-groups.md` said "zero gap and shared borders"; it was inferred from the M3 article before
  the file was mounted. Doc corrected. Second Phase-3 prose claim to fail against the file.
- **#140 — selection changes the segment's shape**, square step → pill. This inverts toggle buttons
  (leaf 2), where selection deliberately leaves geometry alone.

### Members are existing components

Icon members are `M3IconButtonToggle`, label members `M3Button`; connected segments use
`ICON_BUTTON_LADDER`. No geometry, state ladder or target box is restated — which is why the group
inherits the nested 48 dp target for free (audit: **276 members, 0 under 48, smallest edge 48**).

The kit ships no `Remove`/`ZoomOut` glyph, so the doc's zoom example cannot be drawn from this icon
set; the default is its other example, previous / next. Same class of gap as the missing plain `Menu`
glyph (app bars) and the missing filled `Favorite` twin (icon buttons).
