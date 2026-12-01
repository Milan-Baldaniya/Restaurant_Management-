# navigation

| component | kit set | variants | proof |
|---|---|---|---|
| `M3AppBar` (+AppBar/ pieces) | — see AppBar/README.md | 28 | proven (Phase B run 1–3) |
| `M3RailItem` | 58016:36307…36550 | **48** (State ×4 × Badge ×3 × Selected ×2 × Show label ×2) | `library/proof/nav/railitem-{light,dark,lighthc,darkhc}.png` — 24/24 live · I7+I8 24/24, live pointer-physics proof |

| `M3NavigationRail` | 58016:36880…36948 | **8** (Alignment × Nav items 3…6) | `library/proof/nav/rail-{light,dark,lighthc,darkhc}.png` — all green, I7+I8 full |

| `M3RailItemHorizontal` | 58016:36558…36665 | **24** (State ×4 × Badge ×3 × Selected ×2) | **PENDING — board not yet built** (expanded-rail board proves item + containers together; LEDGER resume point) |

Queued per the LEDGER: Rail expanded (16) → Rail expanded (16; needs the
Horizontal nav item, band 2) → Drawer. The 57547 “navigation bar” set and its ~88 item-state dirs are
XR — EXCLUDED per the standing ruling (confirmed by reading the instancing containers).

## M3NavigationDrawer + M3DrawerItem — PROVEN 2026-08-15 (DEPRECATED in Expressive)

The kit's drawer, 51593:5827: 360 wide · radius 16 · surface-container-low · pad 12. Items carry the
file's full 16-symbol grammar — Selected ×2 × State ×4 (no Disabled) × Show icon ×2 — as
`M3DrawerItem` (56-high r100 pill, gap 12, pad 16/24 by Show icon, label 14/20 at w600 selected /
w500 unselected, trailing badge label, live pointer + keyboard physics on the motion tokens).
Section headers 56 high pad-inline 16; sections divide with `M3Divider inset="middle-inset"`.
State layers per ruling #143 (hover 8 / focus 10 / pressed 10); kit split logged as #284.
In M3 Expressive the drawer is superseded by `M3NavigationRailExpanded` — shipped for coverage,
marked @deprecated. Proof: `../../proof/nav/drawer-{light,dark,lighthc,darkhc}.html` + PNGs.

## M3NavigationBar + M3NavBarItem — PROVEN 2026-08-16 (Navigation family CLOSED)

The classic MOBILE navigation bar from the kit's \`Nav items\` rows (the 57547 "Navigation bar" set
is XR, excluded). \`M3NavBarItem\` carries the file's TWO bands verbatim — vertical (5 symbols only:
56×32 r16 pill, 12/16 label below) and horizontal (full 24: 40-high r20 pill, label inside, badges
at the file's offsets) — with live pointer/keyboard physics. \`M3NavigationBar\` is the 7 row
symbols: vertical 412×64 (3-5 items, centered) and horizontal 741×64 (3-6 items, pad-inline 160,
space-between), surface-container fill. Discrepancies: #285 (selected vertical label = secondary,
the file's own ink) · #286 (flex compression fix). Proof: \`../../proof/nav/navbar-*.html\` + PNGs.

## M3SearchBar + M3SearchView — PROVEN 2026-08-16 (Search family CLOSED)

Bar: the file's 6 symbols — State E/H/P (NO Focused/Disabled in the kit; live keyboard focus still
draws the ring) × Show avatar (30 dp monogram vs 2nd icon-button). 360×56 r28
surface-container-high, menu + hint + search. Views: the four measured geometry classes ×
Configuration — m3 full-screen (412 bleed, header 72) / m3 docked (360 r28) / expressive
full-screen (412 r16) / expressive docked (360, results r12) — results are a children slot
(compose M3ListItem). #287: the kit's own \`menu\` glyph (54616:25397) registered verbatim;
rail/expanded/app-bar leading glyphs corrected from the MenuOpen substitution, RC re-captured.
Proof: \`../../proof/nav/search-*.html\` + PNGs.

## Tabs — 50 / 50 (10 bars + 5 bands × 8) — CLOSED

Fixed|Scrollable × Primary|Secondary × Layout — **Secondary ships no icon-only** (10 bars, not 12).
Bar 360 × (64 stacked | 48), 1px `outline-variant` divider; fixed = equal thirds, scrollable =
pad-52 + hug. Primary indicator: 20×3 `primary` pill (verbatim radii per band); secondary:
full-tab 2px underline. The bar draws ONE indicator and slides it between tabs on the motion
tokens; reduced motion snaps. File-read state receipt worth naming: the UNSELECTED label promotes
`on-surface-variant` → `on-surface` on hover/focus/press. #292: the style-axis prop is `variant`
(a `style`-named axis collides with CSS in destructuring).

```jsx
<M3Tabs configuration="fixed" variant="primary" layout="label-icon"
  tabs={['Flights', 'Trips', 'Explore']} defaultIndex={0} onChange={setTab} ariaLabel="Sections" />
```

## Toolbars — FAMILY CLOSED: 139 / 139 (Generation A 56 + Generation B 83)

6 bars (Floating H/V + Docked H × Standard|Vibrant — no Docked×Vertical) + 6 item bands.
Floating: r32, FIXED 64 cross (the 48 targets overhang the 12 dp padding, as the file's slots do),
pad 12/8, gap 4, level-3 shadow. Docked: 412×64 square. **Vibrant selection LIGHTENS** to
`surface-container` + `on-surface` — the reverse of standard's `secondary-container` deepening.

```jsx
<M3Toolbar configuration="floating" color="vibrant" ariaLabel="Edit tools">
  <M3ToolbarItem kind="icon-button" color="vibrant" icon="ArrowBack" aria-label="Back" />
  <M3ToolbarItem kind="icon-toggle" color="vibrant" selected={fav} onClick={toggleFav} aria-label="Favourite" />
  <M3ToolbarItem kind="label-toggle" color="vibrant" label="Label" />
</M3Toolbar>
```

### Generation B — the Elevation set (83/83)

A full-pill r72 bar (fixed 72 cross, pad 12, gap 4) with a **56 FAB companion** at gap 8. The
Elevation axis names the pill's FILL (surface-container / high / highest / tertiary-container) —
no shadow. **#293**: the three block groups' selection chips are FIXED-role tokens —
secondary-fixed-dim, tertiary-fixed-dim, secondary-container — settled by the labels' exact
on-role values against stale icon literals. Pass them to `M3ToolbarItem` via `color`.

```jsx
<M3ElevationToolbar elevation="tertiary-container" fab={<M3Fab ariaLabel="Add" />} ariaLabel="Tools">
  <M3ToolbarItem kind="icon-toggle" color="fixed-tertiary" selected={on} onClick={flip} aria-label="Star" />
</M3ElevationToolbar>
```

## M3NavigationDrawer — MODAL/DOCKED extension, ruling #310 — PROVEN 2026-08-18

The kit defines exactly ONE drawer symbol (51593:5827, re-verified 2026-08-18 by fig_grep
"Navigation drawer": it sits in /Navigation/Deprecated and carries no variant axis), so the
modal/docked BEHAVIOUR is ours — labelled so, and it does NOT define its own contract: the module
imports `SIDE_DRAWER_BEHAVIOUR.contract` from M3SideSheet (#309), and `verifyNavigationDrawerOverlay()`
asserts object identity, so the two drawers cannot drift apart.

- `presentation="inline"` (default) is byte-for-byte the kit specimen: no wrapper, no role, no
  transform, r16 on surface-container-low, pad 12. The 1/1 verification stands unchanged.
- `presentation="overlay" type="modal"` (compact/medium): fixed, edge-anchored, slide + scrim fade on
  medium2/emphasized, scrim at `state.scrim`, focus in → trapped → Escape/scrim → restored,
  host-granted inertness via `inertTarget`.
- `presentation="overlay" type="standard"` (expanded, docked): r0 on `surface`, edge divider facing
  the content, no scrim, no trap, page keeps its focus order.
- `anchor` is LOGICAL (`left` = inline-start default, `right` = inline-end); slide direction is read
  from the mounted node's computed `direction`, so RTL mirrors without a second variant.

SEMANTICS — the one deliberate difference from M3SideSheet: a drawer is a navigation LANDMARK, so the
modal overlay does not overwrite `<nav>` with `role="dialog"`. The dialog wrapper carries
`role="dialog"` + `aria-modal="true"` + the accessible name, and the `<nav aria-label>` landmark is
preserved inside it.

Still DEPRECATED in Expressive (superseded by M3NavigationRailExpanded). The extension exists so
products still carrying a drawer inherit the adopted contract rather than inventing one.
Card: `navdrawer.card.html`.
