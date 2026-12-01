'use client';

// Scoped geometry/typography overrides for M3* internals that the kit's baseline renders differently.
// Every rule is prefixed `.kit-ec` (the root of EnterpriseConsole), so nothing leaks to other M3 usage on the
// page. They target the library's own data-m3-* attributes (stable hooks the components emit) because the
// M3* components accept no className and pin these values inline; `!important` is therefore required.
// Each block says what the M3 component pins and what the baseline (Ent / MUI) renders. See PORT-NOTES.md §3.

const RULES = [
  // ── Typeface ─────────────────────────────────────────────────────────────────────────────────
  // Several M3* components set `fontFamily: theme.typography.fontFamily` inline, which the library theme defines as "Google Sans Text"
  // (falls back to Roboto). The kit's baseline renders everything in the system plain face (--md-ref-typeface-plain = Roboto Flex).
  '.kit-ec *:not(.material-symbols-rounded):not(svg){font-family:var(--md-ref-typeface-plain) !important}',

  // ── Icon button hit area (M3IconButton) ──────────────────────────────────────────────────────
  // M3IconButton's <button> is natively the 48 dp target; the KitIconButton adapter sizes it to the 40 dp container the
  // baseline paints (30 narrow, 60 wide) inside a 48 dp layout box that is NOT clickable. The source's EntIconButton fixes
  // exactly this with an ::after overlay ("the 48dp target real without changing the visual container"), and the source's
  // own verifyCompliance measures that pseudo-element. Without it the port's real target was 40x40 (30x40 for the table's
  // "More actions") — found by comparing the audit: 0 of 8 probe points in the 48 dp zone hit the button. Restored here.
  // Text buttons and chips get no overlay on purpose: 40 dp / 32 dp are documented exceptions (.clauderules §5).
  '.kit-ec button[data-m3-iconbutton]{position:relative}',
  '.kit-ec button[data-m3-iconbutton]::after{content:"";position:absolute;inset-block-start:50%;inset-inline-start:50%;transform:translate(-50%,-50%);width:max(48px,100%);height:48px}',
  // Same for the checkbox: the adapter sizes its layout box to the baseline's 46 dp; the 48 dp target is made real the same way.
  '.kit-ec [data-m3-checkbox]{position:relative}',
  '.kit-ec [data-m3-checkbox]::after{content:"";position:absolute;inset-block-start:50%;inset-inline-start:50%;transform:translate(-50%,-50%);width:max(48px,100%);height:max(48px,100%)}',

  // ── Selected list row ink in high contrast (PASS B) ──────────────────────────────────────────
  // The selected row paints a primary @ 10% wash (what the baseline renders) with on-secondary-container ink. In the two
  // high-contrast schemes secondary-container is a DARK tone, so its on-colour is white: white text on a light wash
  // (1.44:1 in the source, 1.05:1 here). Ink follows the wash in high contrast only; every other mode is unchanged.
  ':root[data-contrast="high"] .kit-ec [data-kit-selected="true"]{color:var(--md-sys-color-on-surface) !important}',

  // ── Calendar cell (M3CalendarCell) ───────────────────────────────────────────────────────────
  // M3: date numerals in label-medium (12/16, 500, 0.1 px). Baseline EntDatePicker: body-large (16/24, 400).
  '.kit-ec [data-m3-cell] button > span{font-size:var(--md-sys-typescale-body-large-size) !important;line-height:var(--md-sys-typescale-body-large-line-height) !important;letter-spacing:var(--md-sys-typescale-body-large-tracking) !important;font-weight:400 !important}',

  // ── Radio label ──────────────────────────────────────────────────────────────────────────────
  // M3Radio: 48 dp control + 4 dp gap before the label; EntRadio's FormControlLabel: the label starts at +48.
  '.kit-ec [data-m3-radiogroup] [role="radio"] > span:last-child:not(:first-child){margin-left:-4px}',

  // ── Checkbox label ───────────────────────────────────────────────────────────────────────────
  // M3Checkbox puts the label 4 dp after its 48 dp box; EntCheckbox's FormControlLabel puts it 6 dp after.
  '.kit-ec [data-m3-checkbox] > span:last-child:not(:first-child){margin-left:2px}',

  // ── Text field (M3TextField, single line) ────────────────────────────────────────────────────
  // M3 (filled, floated): a 16 dp label above a 48 dp-min input inside the fixed 56 dp box, so the label climbs out of the field.
  // Baseline MUI FilledInput: label centre ~12 dp above the value, both inside the 56 dp box. The body line is pinned to 24 dp.
  '.kit-ec [data-m3-textfield="filled"] [data-m3-tf-body]{min-height:0 !important;height:24px !important}',
  // Outlined: M3 places the floated label ~20 dp above the border (relative to a 48 dp input column); MUI's notch label is centred on the
  // border, its text starting 2 dp right of M3's.
  '.kit-ec [data-m3-textfield="outlined"] [data-m3-tf-label="floated"]{top:-4px !important;left:-2px !important}',
  // MUI positions the (shrunk or resting) label 12 dp from the field edge while the value starts at the 16 dp text inset
  // (and after the 24 dp adornment + 16 dp gap when a start icon is present). M3 aligns the label with the value.
  '.kit-ec [data-m3-textfield="filled"] [data-m3-tf-label]{margin-left:-4px}',
  '.kit-ec [data-m3-textfield="filled"][data-m3-lead="true"] [data-m3-tf-label]{margin-left:-44px}',
  // Start adornment: MUI 16 dp inset + 24 dp icon + 16 dp gap = value at +56. M3: 48 dp slot, icon centred, value at +48.
  '.kit-ec [data-m3-tf-leading]{width:56px !important;box-sizing:border-box;padding-left:16px;justify-content:flex-start !important;transform:translateY(8px)}',
  // Supporting text: MUI helper text = 3 dp margin + 16 dp line (19). M3 = 20 dp row with 4 dp top padding.
  '.kit-ec [data-m3-tf-supporting]{height:19px !important;padding-block:3px 0 !important}',
  // MUI's resting filled underline is the text colour at 42 % (light schemes) / 70 % (dark schemes); M3 draws it in full on-surface.
  '.kit-ec [data-m3-textfield="filled"][data-m3-state="enabled"] [data-m3-tf-indicator],.kit-ec [data-kit-underline="rest"]{background:color-mix(in srgb, var(--md-sys-color-on-surface) 42%, transparent) !important}',
  ':root[data-theme^="dark"] .kit-ec [data-m3-textfield="filled"][data-m3-state="enabled"] [data-m3-tf-indicator],:root[data-theme^="dark"] .kit-ec [data-kit-underline="rest"]{background:color-mix(in srgb, var(--md-sys-color-on-surface) 70%, transparent) !important}',

  // ── List row (KitListItem) ───────────────────────────────────────────────────────────────────
  // EntListItem pins its container on hover (`&&:hover` outranks MUI's `.Mui-selected` wash), so a selected row under the pointer is the
  // solid secondary-container (+ the 8 % state layer); unhovered it is the primary 10 % wash set in KitListItem.
  '.kit-ec [data-kit-selected="true"]:hover{background:var(--md-sys-color-secondary-container) !important}',

  // ── Icons (M3Icon) ───────────────────────────────────────────────────────────────────────────
  // M3Icon re-sets the <svg>'s innerHTML on every render (verified: the glyph <path> is replaced on each hover/press state change
  // of its button). A click whose pointerdown lands on a glyph pixel then has a removed target at pointerup and the browser drops
  // the click. With the glyph paths out of hit-testing the (persistent) <svg> takes the pointer events instead.
  '.kit-ec svg *{pointer-events:none}',

  // ── Menu (M3Menu / M3MenuItem) ───────────────────────────────────────────────────────────────
  // M3: surface-container-low, 16 dp radius, 2 dp list padding, 20 dp glyph + 8 dp gap, label 14/20 w500. Baseline MUI Menu paper:
  // surface-container, 4 dp radius, 8 dp list padding; MenuItem = 24 dp glyph + 12 dp gap, ListItemText body-large (16/24 w400).
  '.kit-ec [data-m3-menu]{border-radius:4px !important;background-color:var(--md-sys-color-surface-container) !important;padding-block:8px !important}',
  '.kit-ec [data-m3-menu-row]{gap:12px !important}',
  '.kit-ec [data-m3-menu-row] > span[aria-hidden="true"]{width:24px !important;height:24px !important}',
  '.kit-ec [data-m3-menu-row] > span[aria-hidden="true"] > svg{width:24px !important;height:24px !important}',
  '.kit-ec [data-m3-menu-label]{font-size:var(--md-sys-typescale-body-large-size) !important;line-height:var(--md-sys-typescale-body-large-line-height) !important;letter-spacing:var(--md-sys-typescale-body-large-tracking) !important;font-weight:400 !important}',
  // EntMenu's `destructive` item: error ink on label and glyph (no M3MenuItem prop for it; the kit tags the item).
  '.kit-ec [data-kit-destructive] [data-m3-menu-label],.kit-ec [data-kit-destructive] [data-m3-menu-row] > span[aria-hidden="true"]{color:var(--md-sys-color-error) !important}',

  // ── Button (M3Button, used through KitButton) ────────────────────────────────────────────────
  // M3Button wraps the label in a span inside the padded button. The kit's EntButton renders the label as a text node of
  // the <button> itself; KitButton puts the padding on its own label wrapper and the library span steps out of the box tree.
  '.kit-ec [data-m3-variant] > span{display:contents !important}',

  // ── Navigation rail (M3RailItem) ─────────────────────────────────────────────────────────────
  // M3: label in "Google Sans Text" at 0.1 px tracking, weight 500 selected/unselected, selected ink `secondary`.
  // Baseline: Roboto Flex, label-medium 0.5 px tracking, weight 600 when selected, selected ink on-secondary-container.
  // In both high-contrast schemes on-secondary-container is the extreme dark/light value and the label is NOT on the pill, so it is
  // unreadable in the baseline (source defect); the M3 role `secondary` is kept there.
  '.kit-ec [data-m3-rail-label]{letter-spacing:var(--md-sys-typescale-label-medium-tracking) !important}',
  '.kit-ec [data-m3-rail-item="selected"] [data-m3-rail-label]{font-weight:600 !important;color:var(--md-sys-color-on-secondary-container) !important}',
  ':root[data-theme$="high-contrast"] .kit-ec [data-m3-rail-item="selected"] [data-m3-rail-label]{color:var(--md-sys-color-secondary) !important}',
  // Hover: EntNavigationRail's ListItemButton paints the 8 % state layer over the WHOLE 12 dp-radius item (and unselected items
  // take the on-surface ink); M3RailItem lays it on the 56x32 pill only.
  '.kit-ec [data-m3-rail-item]{border-radius:12px !important}',
  '.kit-ec [data-m3-rail-pill] > [data-m3-state-layer]{display:none}',
  '.kit-ec [data-m3-rail-item="unselected"]:hover{background-color:color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent) !important}',
  '.kit-ec [data-m3-rail-item="selected"]:hover{background-color:color-mix(in srgb, var(--md-sys-color-on-secondary-container) 8%, transparent) !important}',
  '.kit-ec [data-m3-rail-item="unselected"]:hover [data-m3-rail-label],.kit-ec [data-m3-rail-item="unselected"]:hover [data-m3-rail-pill] > span[aria-hidden="true"]{color:var(--md-sys-color-on-surface) !important}',
  // M3: badge sits inside the pill (top -4 / end 4). Baseline: MUI rectangular overlap — centred on the pill's top-right corner.
  '.kit-ec [data-m3-rail-badge="large"]{top:0 !important;right:0 !important;inset-inline-end:0 !important;transform:translate(50%,-50%)}',
  // M3Badge lg: 4 px side padding, 0.1 px tracking. Baseline MUI badge: 6 px side padding, 0.5 px tracking.
  '.kit-ec [data-m3-badge="lg"]{padding-inline:6px !important}',
  '.kit-ec [data-m3-badge="lg"] > span{letter-spacing:var(--md-sys-typescale-label-small-tracking) !important}',

  // ── Segmented button (M3SegmentedButton) ─────────────────────────────────────────────────────
  // M3: `flex:1 1 0` equal-width segments with an ellipsising label (truncates to "Comfo…" once the group hugs).
  // Baseline: ToggleButtonGroup — segments hug their content, 20 px check glyph.
  '.kit-ec [data-m3-segmented] > [role="radio"]{flex:0 0 auto !important}',
  '.kit-ec [data-m3-segmented] > [role="radio"] > span{overflow:visible !important;text-overflow:clip !important}',
  '.kit-ec [data-m3-segmented] > [role="radio"] > svg{width:20px !important;height:20px !important}',

  // ── Tabs (M3Tabs, variant "secondary", layout "label") ───────────────────────────────────────
  // M3: 16 dp tab padding, no min width, 2 dp square indicator. Baseline MUI Tab: 8 dp padding, min width 90, 3 dp indicator with a
  // 3/3/0/0 radius spanning the tab. (The secondary variant is used because its indicator spans the tab and its selected ink is on-surface.)
  '.kit-ec [data-m3-tabs] [role="tab"]{padding:0 8px !important;min-width:90px;flex:0 0 auto !important}',
  '.kit-ec [data-m3-tabs-indicator]{height:3px !important;border-radius:3px 3px 0 0 !important}',

  // ── Split button (M3SplitButton, size sm) ────────────────────────────────────────────────────
  // M3: two painted halves 2 dp apart with 4 dp inner corners, 48 dp row, 12 dp label end padding, 48 dp menu half.
  // Baseline MUI ButtonGroup: one joined 40 dp pill, 16 dp padding + 1 dp divider border on the label half, 40 dp menu half.
  '.kit-ec [data-m3-split]{gap:0 !important;min-height:40px !important}',
  '.kit-ec [data-m3-split] > [data-m3-half]{min-height:40px !important}',
  '.kit-ec [data-m3-split] > [data-m3-half="trailing"]{width:40px !important;min-width:40px !important}',
  '.kit-ec [data-m3-split] > [data-m3-half="leading"] > div{border-radius:20px 0 0 20px !important;border-inline-end:1px solid color-mix(in srgb, var(--md-sys-color-primary) 80%, var(--md-sys-color-scrim))}',
  '.kit-ec [data-m3-split] > [data-m3-half="trailing"] > div{border-radius:0 20px 20px 0 !important}',
  '.kit-ec [data-m3-split] > [data-m3-half="leading"] > div > span{padding-inline-end:16px !important}',

  // ── Side sheet (M3SideSheet, modal type, inline) ─────────────────────────────────────────────
  // M3: 76 dp header (12/12/16/24 padding, top-aligned), title 22/28 in on-surface-variant. Baseline EntSideSheet: 88 dp header
  // (24/24/16/24), items centred on a 48 dp row, 8 dp gap, title in on-surface.
  '.kit-ec [data-m3-side-sheet-header]{height:88px !important;min-height:88px !important;padding:24px 24px 16px 24px !important;align-items:center !important;gap:8px}',
  '.kit-ec [data-m3-side-sheet-headline]{color:var(--md-sys-color-on-surface) !important;letter-spacing:normal !important}',

  // ── Checkbox (M3Checkbox) ────────────────────────────────────────────────────────────────────
  // M3: unselected 2 dp stroke in `on-surface`. Baseline EntCheckbox: `on-surface-variant`.
  '.kit-ec [data-m3-checkbox="unselected"] [data-m3-state-layer] > span{box-shadow:inset 0 0 0 2px var(--md-sys-color-on-surface-variant) !important}',

  // ── Chips (M3FilterChip / M3AssistiveChip / M3InputChip) ─────────────────────────────────────
  // M3 draws an unselected outlined chip's stroke as an inset shadow in outline-variant (1.62:1) with no layout cost.
  // Baseline MUI chip: a 1 px border in `outline` that takes layout (+2 px width). Selected chips have no stroke in either.
  '.kit-ec [data-m3-chip="filter"][data-m3-chip-style="outlined"][data-m3-selected="false"] [data-m3-chip-visual],.kit-ec [data-m3-chip="assistive"][data-m3-chip-style="outlined"] [data-m3-chip-visual],.kit-ec [data-m3-chip="input"][data-m3-selected="false"]{box-shadow:none !important;border:1px solid var(--md-sys-color-outline)}',
  // M3InputChip label-only pads 12 px at the start; EntChip pads 16 px (8 px when a glyph leads).
  '.kit-ec [data-m3-chip="input"][data-m3-config="label-only"]{padding-left:16px !important}',
].join('\n');

export function KitStyles() {
  // dangerouslySetInnerHTML: React would HTML-escape `>` (the child combinator) in a text child, which a <style> element does not decode.
  return <style dangerouslySetInnerHTML={{ __html: RULES }} />;
}
