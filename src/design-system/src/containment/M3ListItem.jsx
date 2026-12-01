import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3Checkbox } from '../selection/M3Checkbox.jsx';
import { M3Radio } from '../selection/M3Radio.jsx';
import { M3Switch } from '../selection/M3Switch.jsx';
import { M3Avatar } from './M3Avatar.jsx';
import { M3FocusRing } from '../foundations/M3FocusRing.jsx';
import { M3IconButton } from '../actions/M3IconButton.jsx';
import { M3ListAccordionButton } from './M3ListAccordionButton.jsx';
import { LIST_DENSITY, LIST_ITEM_MEASURED } from './m3-list-item-variants.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3ListItem — Lists leaf 1: the list item row.

   VARIANTS ARE ENUMERATED, NEVER COMPUTED (#223). This component renders whatever
   `m3-list-item-variants.js` lists; that table is read out of the .fig with a node id per row. Density
   0 is 85 rows, not the seed's 238 — a cross-product would have invented ~150 rows the kit does not
   contain, and every one would have passed every check in the registry.

   MEASURED, EXACT (51964:63038 / 65925 / 68563):
     row        360 wide · minHeight 56 / 48 / 40 for density 0 / −2 / −4 · fill `surface`
     inner      row, gap 16, padding 8·16 / 4·16 / 0·16 by density, align centre, stretch
     content    column, justify centre, align start, grows, overflow hidden
     trailing supporting text  11 / 16, **tracking 0.1**, weight 500, `on-surface-variant`, right
     divider    full-width, 1 dp — see #222 for the −4 case, which transcribes as 0

   #87 — minHeight, NEVER height. The kit pins a hard height; a hard height clips a wrapped headline,
   and 3-line rows exist precisely so text can wrap. Height is a floor.

   #67 — THE WHOLE ROW IS THE TARGET. A 18 dp checkbox inside a 56 dp row is not the thing you press:
   the row is. The row carries the interactive role and the state; the embedded control is a visual
   affordance. `selectionOwner="control"` inverts that for the case where a row holds several
   independently-operable controls — but it is not the default, because two elements announcing the
   same boolean is the #184 false-claim defect wearing an accessibility costume.

   #88 — dragged is 16% state layer AND elevation level 5, distinct from pressed's 10%. Same ruling as
   #59 for cards: pressed and dragged must not share a body.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* The kit's trailing supporting text tracks 0.1, where labelSmall tracks 0.5 — off-scale, named once.

   LEADING SLOTS, NOW MEASURED FROM THE FILE (#234, #235). The image and video sizes were previously
   taken from M3's PUBLISHED ladder and flagged unverified under #178; that guess produced wrong row
   heights, which L caught. Read from the .fig at 1-line, density 0:

     leading    slot        stated row height
     icon       24 × 24     56
     monogram   40 × 40     56
     image      56 × 56     72
     video      114 × 64    88      ← the published ladder says 100 × 56; the file says 114 × 64

   The image guess happened to be right; the video guess was wrong on both axes.

   ── THE HEIGHT MODEL, AND WHY 88 IS NOT AUTHORED AFTER ALL (#236 → #237) ─────────────────────────
   #236 concluded the row height was authored per variant and underivable, because 64 + 8 + 8 = 80, not
   88. It was one measurement short. The file's own padding, read from three rows:

     Condition1LineLeadingIcon13   padding "8px 16px"    height 56
     Condition1LineLeadingVideo11  padding "12px 16px"   height 88   ← VIDEO PADS 12, NOT 8
     Condition2LineLeadingImage20  padding "8px 16px"    height 72

   Video rows pad 12 where icon and image rows pad 8 — but "12 for video" was itself too narrow (#242).
   `Condition3LineLeadingNone45` has NO leading at all and also pads 12, with content 80 and height 104.
   The padding does not track the leading; it tracks the CONTENT HEIGHT:

       content = max( text lines,  leading slot )
       padY    = content >= 64 ? 12 : 8          (−4 per density step)
       row     = max( minHeight(condition, density),  content + 2 × padY )

   with minHeight 56 / 72 / 88 by condition at density 0, −8 per density step. Every measured row
   reconciles, and the threshold is exactly where 8 dp padding would stop fitting the condition floor:

     1-line icon      text 24, slot 24  → 24 → pad 8  → max(56, 40)  = 56   ✓
     1-line none+ovl  text 40, slot 0   → 40 → pad 8  → max(56, 56)  = 56   ✓
     1-line image     text 24, slot 56  → 56 → pad 8  → max(56, 72)  = 72   ✓
     1-line video     text 24, slot 64  → 64 → pad 12 → max(56, 88)  = 88   ✓
     2-line image     text 44, slot 56  → 56 → pad 8  → max(72, 72)  = 72   ✓
     3-line none      text 64, slot 0   → 64 → pad 12 → max(88, 88)  = 88   ✓
     3-line none+ovl  text 80, slot 0   → 80 → pad 12 → max(88, 104) = 104  ✓

   Three times now the model has been one term short — #236 said "not derivable", #237 said "per
   leading", and both were generalisations from too few rows. The rule that finally holds was found the
   same way each correction was: by reading another row of the file instead of reasoning from the last
   one. */
export const LIST_MEASURED = {
  trailingTracking: '0.1px',
  /* Vertical padding is a function of the LEADING, not of the row (#237). */
  padBlockBase: 8,
  padBlockTall: 12,
  tallContentThreshold: 64,
  headlineHeight: 24,
  supportingHeight: 20,
  leadingSlotHeight: { none: 0, icon: 24, monogram: 40, image: 56, video: 64, checkbox: 24, radio: 24, switch: 32, indent: 32, avatar: 40, 'icon-button': 48, slot: 40 },
  /* The 2026-08-15 building-block sweep (59106:13334…13383) added four leading kinds and four trailing
     kinds, each measured from its own symbol: indent 20×32 (an empty spacer padded 8 inline) · avatar
     40×40 round PHOTO — a DIFFERENT block from the monogram's initial disc, read against 51964:70952
     before assuming (#191 discipline) · icon-button 48×48 delegating to the standard round small
     M3IconButton (the file instances `Icon button` verbatim) · slot 53×40 r12 caller-content ·
     trailing text 14/20 w500 tracking 0.1 (⌘C — NOT the density set's 11/16 trailing supporting
     text; two different blocks) · accordion button 32×40 → M3ListAccordionButton. */
  indentWidth: 20,
  indentHeight: 32,
  avatarSlot: 40,
  slotMin: { w: 53, h: 40, r: 12 },
  trailingTextType: { size: 14, lineHeight: 20, weight: 500, tracking: '0.1px' },
  /* Measured in every Overline/Overline.jsx in the file. */
  overlineHeight: 16,
  /* minHeight by condition at density 0; −8 per density step. */
  minHeightByCondition: { '1': 56, '2': 72, '3+': 88 },
  iconSlot: 24,
  monogramSlot: 40,
  imageSlot: 56,
  videoWidth: 114,
  videoHeight: 64,
  dividerHeight: 1
};

const SELECTION_LEADINGS = ['checkbox', 'radio', 'switch'];

/* #238 — THE LAST 8 dp, AND IT WAS NOT THE OVERLINE AT ALL.
   Measured directly: on a 1-line overline row the content column is 48 tall while its two lines sum to
   40 — the overline sits at top 4, the headline at top 20, i.e. 40 of content CENTRED in 48. So the
   column was not driving the height; something else in the row was 48 tall. That something is the
   embedded selection control, which carries its own 48 dp TARGET BOX (the #67 fix, correct when the
   control stands alone). 48 + 8 + 8 = 64 — exactly the row height, and exactly the 8 dp overshoot.

   The overline was a red herring twice over: it appears in the same rows as a trailing control, and its
   own block really is 16 dp. Guessing at the type role (#238's first attempt) could never have fixed it.

   The resolution follows from #67 rather than fighting it: INSIDE a list row the ROW is the 48 dp
   target, so the control must not claim one too. It renders at its VISUAL size and its target box is
   allowed to overflow the slot without affecting layout. */
const CONTROL_SLOT = {
  checkbox: { width: 24, height: 24 },
  radio: { width: 24, height: 24 },
  switch: { width: 52, height: 32 }
};

/* When the ROW owns the selection (#67) the embedded control is a visual affordance, so it must leave
   the TAB ORDER as well as the accessibility tree. `aria-hidden` alone is not enough — an element that
   is hidden from assistive tech but still focusable is worse than either: keyboard focus lands on
   something a screen reader will not announce. Sweep C10 found 49 such focusable, nameless spans
   sitting behind the aria-hidden wrappers. */
function useInertSubtree(active) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!ref.current || !active) return;
    const nodes = ref.current.querySelectorAll('[tabindex], button, a[href], input, select, textarea');
    for (let i = 0; i < nodes.length; i++) nodes[i].setAttribute('tabindex', '-1');
  });
  return ref;
}

function LeadingSlot({ kind, checked, disabled, thumbnailSrc, iconName, slotContent, expanded, onToggle, text }) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const m = LIST_MEASURED;
  if (kind === 'none') return null;
  if (kind === 'icon') return <M3Icon name={iconName || 'Settings'} size={m.iconSlot} />;
  if (kind === 'monogram') return <M3Avatar style="monogram" name="Ada Lovelace" monogram="A" />;
  /* The 2026-08-15 building-block kinds — each from its own symbol, see LIST_MEASURED note. */
  if (kind === 'indent') return <span data-m3-indent="" aria-hidden="true" style={{ display: 'block', width: m.indentWidth, height: m.indentHeight, flexShrink: 0 }} />;
  if (kind === 'avatar') return <M3Avatar name="Ada Lovelace" alt="Ada Lovelace" size={m.avatarSlot} src={thumbnailSrc} />;
  if (kind === 'icon-button') return <M3IconButton generation="filled" size="sm" icon={iconName || 'StarsFilled'} label="Action" state={disabled ? 'disabled' : 'enabled'} />;
  if (kind === 'accordion') return <M3ListAccordionButton expanded={!!expanded} onToggle={onToggle} state={disabled ? 'enabled' : undefined} />;
  if (kind === 'text') {
    const t = LIST_MEASURED.trailingTextType;
    return <span data-m3-trailing-text="" style={{
      fontFamily: theme.typography.fontFamily, fontSize: t.size, lineHeight: t.lineHeight + 'px',
      fontWeight: t.weight, letterSpacing: t.tracking, color: v.onSurfaceVariant,
      textAlign: 'right', whiteSpace: 'nowrap'
    }}>{text || '\u2318C'}</span>;
  }
  if (kind === 'slot') {
    return (
      <span data-m3-slot="" style={{
        display: 'grid', placeItems: 'center', minWidth: m.slotMin.w, minHeight: m.slotMin.h,
        borderRadius: m.slotMin.r, flexShrink: 0,
        /* Empty slots show the kit's own placeholder treatment: the shared Slot-component's tinted box. */
        backgroundColor: slotContent ? 'transparent' : v.surfaceContainerHigh
      }}>{slotContent || null}</span>
    );
  }
  /* #249 — THE THUMBNAIL SLOTS ARE NOT EMPTY CONTAINERS IN THE FILE, and they were empty here.
     `.Building Blocks/image-Thumbnail` (51964:70966) and `video-Thumbnail` (51964:70968) each fill their
     box with `url(./assets/bccf40ef0d51ade3…) center / cover` — a photograph. That bitmap did NOT survive
     the .fig export (the reference resolves to `bccf40ef0d51ade3.missing.txt`), so it cannot be copied.
     What the same page DOES ship is the kit's own thumbnail placeholder, `Type=Image` (59106:13337) and
     `Type=Video`: the real bitmap `054dfe02e425078f.png` drawn `center / contain no-repeat` over
     `rgb(236,230,240)` — surface-container-high. That bitmap is copied verbatim to
     ./assets/list-thumbnail-placeholder.png and used here; nothing is redrawn (the portrait rule from
     Avatars), and no photo is invented for a slot whose photo the export lost.
     `contain` is the file's own fit for this graphic — `cover` belongs to the photograph and would crop it.
     No radius: 70966/70968 state none (the 4 dp radius belongs to Type=Image's frame, not the row's). */
  if (kind === 'image' || kind === 'video') {
    const isVideo = kind === 'video';
    return <div
      data-m3-thumbnail={kind}
      role="img"
      aria-hidden="true"
      style={{
        width: isVideo ? m.videoWidth : m.imageSlot,
        height: isVideo ? m.videoHeight : m.imageSlot,
        flexShrink: 0,
        backgroundColor: v.surfaceContainerHigh,
        backgroundImage: 'url(' + thumbnailSrc + ')',
        backgroundSize: 'contain',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    />;
  }
  /* No `presentational` prop: it is not part of these components' APIs and React forwards unknown props
     straight to the DOM (the console said so). The row already removes the control from the a11y tree
     with aria-hidden and from the tab order with useInertSubtree — that IS the presentational treatment. */
  const shared = { checked: checked, state: disabled ? 'disabled' : 'enabled' };
  if (kind === 'checkbox') return <M3Checkbox {...shared} />;
  if (kind === 'radio') return <M3Radio {...shared} selected={checked} />;
  if (kind === 'switch') return <M3Switch {...shared} selected={checked} />;
  return null;
}

export function M3ListItem({
  condition = '1',
  leading = 'none',
  trailing = 'none',
  overline = false,
  supportingText = false,
  density = 0,
  alignment,
  state = 'enabled',
  selected = false,
  selectionOwner = 'row',
  interactive: interactiveProp,
  headlineText = 'List item',
  overlineText = 'Overline',
  supportingLineText = 'Supporting line text lorem ipsum dolor sit amet, consectetur.',
  trailingSupportingText,
  /* The trailing slot shares LeadingSlot's renderer, which defaulted every `icon` to the LEADING
     glyph — so a row with an icon on both sides showed the same glyph twice (#277). The trailing
     glyph is now nameable; it still defaults to the leading one when unset. */
  trailingIcon,
  /* Building-block additions (2026-08-15): caller content for `slot` kinds, the accordion affordance's
     state, and the trailing `text` kind's string (the kit's own specimen is ⌘C). */
  leadingSlotContent,
  trailingSlotContent,
  /* Content slot (59106:13383): caller content REPLACING the text block — the content pair's second
     kind (13379 Text is the standard overline/headline/supporting block this component already is). */
  contentSlot,
  trailingText,
  expanded = false,
  showDivider = false,
  /* The kit's copied thumbnail placeholder (#249). Resolves against the PAGE, not this file, so a
     consumer at another depth passes its own path. */
  thumbnailSrc = './assets/list-thumbnail-placeholder.png',
  node,
  onToggle,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, st = theme.m3.state, ts = theme.typography, v = theme.vars.palette.m3;
  const d = LIST_DENSITY[String(density)] || LIST_DENSITY[0];
  /* #242 — a per-condition floor, plus padding driven by CONTENT height (not by leading). */
  const densitySteps = (0 - Number(density)) / 2;
  const rowMinHeight = LIST_MEASURED.minHeightByCondition[condition] - 8 * densitySteps;
  const showsSupporting = supportingText || condition === '3+';
  const multiText = overline || showsSupporting;
  /* #251 — WHERE THE CONTROLS SIT, from the kit's own renders rather than the reconstructed JSX.
     fig_screenshot of 51964:69216 (2-line, overline) and 51964:70038 (3-line): the LEADING control is
     level with the "List item" HEADLINE in both, while the TRAILING icon centres on the row at 1/2-line
     and sits at the top at 3-line. The rule is asymmetric, and neither #245 (both offset to the headline)
     nor #248 (both placed by the row) had it. The .jsx reconstruction flattens the Content column into
     three Overline instances, so its `alignItems` values do not reproduce the file's actual positions —
     for a POSITION dispute the render is the authority, per the mount's own caveat. */
  /* ALIGNMENT IS ITS OWN AXIS (#265). The density sets only ever vary it WITH the condition, so this
     was derived from `condition === '3+'` — correct for all 651 of them, and wrong as a rule. The
     Alignment × State × Selected set (59106:13184…13310) varies it independently: the file's
     Middle-aligned row centres its content (state layer `alignItems: center`, 80 tall) and its
     Top-aligned twin starts at the top (`alignItems: flex-start`, 100 tall) at the SAME condition.
     So `alignment` is now a real prop; omitted, it keeps the condition-derived default that the
     density builds were proven against. */
  const topAligned = alignment ? alignment === 'top' : condition === '3+';
  const textHeight = (overline ? LIST_MEASURED.overlineHeight : 0) + LIST_MEASURED.headlineHeight +
    (showsSupporting ? (condition === '3+' ? LIST_MEASURED.supportingHeight * 2 : LIST_MEASURED.supportingHeight) : 0);
  const slotHeight = LIST_MEASURED.leadingSlotHeight[leading] || 0;
  const contentHeight = Math.max(textHeight, slotHeight);
  const padBlock = Math.max(0,
    (contentHeight >= LIST_MEASURED.tallContentThreshold ? LIST_MEASURED.padBlockTall : LIST_MEASURED.padBlockBase)
    - 4 * densitySteps);
  /* The headline's own top inside the row's content box — the same numbers the height model already uses,
     so the control tracks the text instead of being nudged until it looks right. */
  const contentBoxHeight = Math.max(rowMinHeight - 2 * padBlock, contentHeight);
  const headlineTop = (topAligned ? 0 : Math.max(0, (contentBoxHeight - textHeight) / 2)) +
    (overline ? LIST_MEASURED.overlineHeight : 0);
  const m = LIST_MEASURED;

  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const disabled = state === 'disabled';
  const live = state !== 'enabled' ? state : pressed ? 'pressed' : hovered ? 'hovered' : 'enabled';

  const selectionKind = SELECTION_LEADINGS.indexOf(leading) >= 0 ? leading
    : SELECTION_LEADINGS.indexOf(trailing) >= 0 ? trailing : null;
  const rowOwnsSelection = !!selectionKind && selectionOwner === 'row';

  /* #88 — dragged is its own body: 16% layer AND level 5, never pressed's 10% with no lift. */
  const dragged = live === 'dragged';
  const hc = !!theme.m3.highContrast;
  const layerOpacity = disabled ? 0 : dragged ? st.dragged : stateOpacity(live, st);
  /* The layer's INK follows the container it sits on: on-tertiary-container over a selected row,
     on-surface over an unselected one. A fixed on-surface layer over the tertiary fill is the same
     wrong-backdrop error F2 caught on the hour cell (#181). */
  const layer = stateLayerColor(selected ? v.onTertiaryContainer : v.onSurface, layerOpacity);

  const rowRole = rowOwnsSelection ? (selectionKind === 'radio' ? 'radio' : 'option') : undefined;
  /* `data-m3-selected` MIRRORS an aria claim; it never invents one. Emitted unconditionally it made every
     plain row assert a selection state that no aria attribute backed — the #184 false-claim shape, and
     the C1 sweep caught it on the container board within one run. So it appears only when the row really
     participates in selection: it owns a selection control, or the caller passed the aria itself. */
  const declaresSelection = rowOwnsSelection
    || rest['aria-selected'] != null || rest['aria-checked'] != null || rest['aria-pressed'] != null;
  /* #267 — INTERACTIVITY WAS INFERRED FROM A SELECTION CONTROL, and the file says otherwise. This read
     `rowOwnsSelection && !disabled`, so a row whose leading is a plain icon was never focusable and drew
     no focus ring — while the Alignment × State × Selected set (59106:13184…13310) defines Hovered,
     Focused, Pressed AND Dragged for exactly that row. A row is interactive because the list makes it
     so, not because it happens to hold a checkbox. Now an explicit prop; the default keeps the
     derivation the 651 density rows were proven against, and a composing list passes it. F1 caught it. */
  const interactive = (interactiveProp == null ? rowOwnsSelection : interactiveProp) && !disabled;
  const leadingRef = useInertSubtree(rowOwnsSelection);
  const trailingRef = useInertSubtree(rowOwnsSelection);

  const lines = [];
  /* The file's Overline block is 16 dp tall exactly (every `Overline/Overline.jsx` reports height: 16),
     which is what makes a 1-line row WITH an overline still 56: 16 + 24 + 8 + 8. Leaving the line height
     to the type role rendered it at 24 and pushed the row to 64. */
  /* PORT FIX (high contrast only): a selected row is a tertiary-container FILL. In the standard schemes that container is
     a light tone, so on-surface text clears 4.5:1 on it; in the high-contrast schemes the container is a dark tone and
     on-surface text fell to 1.5-2.1:1 (found by the source's own verifyCompliance on the settings-page template). Ink
     follows the container there, exactly as the state-layer ink above already does. Standard modes are unchanged. */
  const inkOnContainer = selected && !!(theme.m3 && theme.m3.highContrast);
  const headInk = inkOnContainer ? v.onTertiaryContainer : v.onSurface;
  const subInk = inkOnContainer ? v.onTertiaryContainer : v.onSurfaceVariant;
  if (overline) lines.push(['overline', overlineText, { ...ts.labelSmall, lineHeight: LIST_MEASURED.overlineHeight + 'px' }, subInk]);
  lines.push(['headline', headlineText, ts.bodyLarge, headInk]);
  if (supportingText || condition === '3+') {
    lines.push(['supporting', supportingLineText, ts.bodyMedium, subInk]);
  }

  return (
    <div
      role={rowRole}
      aria-selected={rowOwnsSelection && selectionKind !== 'radio' ? selected : undefined}
      aria-checked={rowOwnsSelection && selectionKind === 'radio' ? selected : undefined}
      aria-disabled={disabled ? 'true' : undefined}
      tabIndex={interactive ? 0 : undefined}
      data-m3-list-item={node || (condition + '/' + leading + '/' + trailing)}
      data-m3-condition={condition}
      data-m3-alignment={topAligned ? 'top' : 'middle'}
      {...(declaresSelection ? { 'data-m3-selected': String(!!selected) } : null)}
      data-m3-leading={leading}
      data-m3-trailing={trailing}
      data-m3-state={state}
      data-m3-density={String(density)}
      data-m3-overline={String(!!overline)}
      data-m3-supporting={String(!!supportingText || condition === '3+')}
      data-m3-node={node}
      onClick={interactive && onToggle ? onToggle : undefined}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      style={{
        position: 'relative',
        boxSizing: 'border-box',
        /* The kit's 360 is the SPECIMEN width, not a constraint — same class as #58 (card 360 × 480)
           and #54 (segmented-button widths): a row fills its list. Pinned at 360 it overflowed every
           draggable row, whose handle takes 48 of the container. G3 caught it. `LIST_ITEM_MEASURED.width`
           stays as the recorded measurement; the row no longer pins it. */
        width: '100%',
        /* #87 — a floor, never a cap. Per condition, not per density alone (#237). */
        minHeight: rowMinHeight,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        /* SELECTED IS A CONTAINER FILL, not just an aria attribute (#266). The file gives a selected row
           tertiary-container (#FFD8E4) with on-tertiary-container ink — the same pair the AM/PM selector
           uses (#180) — and its state layer is that INK at the state's opacity (`rgba(99,59,72,0.16)` on
           the dragged/selected node), not on-surface. Until this set was read the component announced
           `aria-selected` while rendering an unselected row: the #184 defect inverted — pixels lying to
           the eye instead of aria lying to a screen reader. */
        backgroundColor: selected ? v.tertiaryContainer : v.surface,
        color: selected ? v.onTertiaryContainer : undefined,
        backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
        /* Standing rule (#39 / #60 / #217): a shadow is not a legal separator in high contrast, and the
           theme flattens every shadow there — so dragged, whose ONLY cue beyond the 16% layer is its
           level-5 lift, would become indistinguishable from pressed. It takes a hairline instead, drawn
           as an INSET ring so it costs no layout (an `outline` here was overridden to `style: none` by
           the baseline stylesheet — silently, which is why G5 measures the cue rather than trusting it). */
        boxShadow: dragged ? (hc ? 'inset 0 0 0 ' + sp[1] / 2 + 'px ' + v.outline : theme.shadows[5]) : 'none',
        opacity: disabled ? st.disabledContent : 1,
        cursor: interactive ? 'pointer' : 'default',
        outline: 'none',
        ...style
      }}
      {...rest}
    >
      <div style={{
        position: 'relative',
        boxSizing: 'border-box',
        /* #251 — A GRID, so the leading control and the headline occupy THE SAME ROW. Every arithmetic
           attempt at this left 2–8 dp of residue: the offset depends on the row's final height, which
           depends on the slot, which depends on the offset. Sharing a grid row is exact by construction,
           and each track still sizes to its content so a 56 or 64 dp thumbnail grows the row as before. */
        display: 'grid',
        /* FOUR tracks: leading · content · trailing supporting text · trailing control. The trailing
           supporting text used to carry no `gridColumn` at all, so it AUTO-PLACED into the first free
           cell — the leading track — and rendered under the icon instead of beside it (#277). An
           unplaced grid child is not a neutral omission; it lands somewhere. Both trailing tracks are
           `auto`, so each collapses to zero width when its slot is empty. */
        gridTemplateColumns: 'auto 1fr auto auto',
        /* Explicit tracks, one per text line: `gridRow: 1 / -1` on the trailing control cannot address
           IMPLICIT tracks — with none declared, `-1` collapses to line 1 and the icon lands in the first
           line's track instead of spanning the block. */
        gridTemplateRows: 'repeat(' + lines.length + ', auto)',
        columnGap: LIST_ITEM_MEASURED.gap,
        rowGap: 0,
        /* The whole text block centres in the content box at 1-line and 2-line, and starts at the top at
           3-line — the file's condition split, now applied once to the grid instead of to three boxes. */
        alignContent: topAligned ? 'start' : 'center',
        paddingBlock: padBlock,
        paddingInline: LIST_ITEM_MEASURED.padInline,
        flexGrow: 1,
        alignSelf: 'stretch'
      }}>
        {leading !== 'none' && (
          <div ref={leadingRef} data-m3-leading-slot={leading} style={{
            flexShrink: 0, display: 'grid', placeItems: 'center', overflow: 'visible',
            width: (CONTROL_SLOT[leading] || {}).width,
            /* #280 — A SLOT MUST NOT GROW THE HEADLINE'S TRACK. #277's explicit tracks let a 40 dp
               monogram or 32 dp switch inflate the headline row (+8/+16 over the kit's heights: 2-line
               monogram 76 vs the file's 72), which the rebuilt density board's G3/L1 caught. A control,
               icon or monogram slot is therefore a headline-line-height box (24) whose visual content
               overflows symmetrically — its centre IS the headline's centre by construction (#251), and
               the track keeps the text's size. Thumbnails are the opposite case: they DRIVE row height
               (#242's content term), so they span every track at their real size. */
            height: leading === 'image' || leading === 'video' ? undefined : LIST_MEASURED.headlineHeight,
            gridColumn: 1,
            gridRow: leading === 'image' || leading === 'video' ? '1 / -1' : (overline ? 2 : 1),
            alignSelf: 'center'
          }}
            aria-hidden={rowOwnsSelection ? 'true' : undefined}>
            <LeadingSlot kind={leading} checked={selected} disabled={disabled} thumbnailSrc={thumbnailSrc}
              slotContent={leadingSlotContent} expanded={expanded} onToggle={onToggle} />
          </div>
        )}

        <div style={{
          /* `display: contents` so the three text spans become grid items of the ROW's grid — that is what
             lets the headline share a track with the leading control. The wrapper stays in the DOM (checks
             and the editor both address it) but contributes no box of its own; each span already carries
             its own overflow and ellipsis, so nothing is lost with the wrapper's. */
          display: 'contents'
        }}>
          {contentSlot ? (
            <span data-m3-content-slot="" style={{ gridColumn: 2, gridRow: '1 / -1', minWidth: 0, display: 'grid', alignItems: 'center', justifyItems: 'start' }}>{contentSlot}</span>
          ) : lines.map(([key, text, role, ink]) => (
            <span key={key} data-m3-line={key} style={{
              ...role, color: ink, maxWidth: '100%', gridColumn: 2, minWidth: 0,
              /* #280 — the kit CAPS supporting text at two lines; the heights L certified (3-line 88,
                 +overline 104, −8 per density rung) are only reproducible with a 2-line supporting block.
                 The earlier clamp was removed because clamp + `overflow: visible` truncated AND spilled at
                 once (text crossing into the next row on narrow swipable rows); the defect was the
                 VISIBLE overflow, not the clamp. Clamped WITH hidden overflow, the block is a fixed
                 2 × 20 dp, nothing spills at any width, and the density board's G3/L1 pass again. */
              overflow: 'hidden',
              display: key === 'supporting' && condition === '3+' ? '-webkit-box' : 'block',
              WebkitLineClamp: key === 'supporting' && condition === '3+' ? 2 : undefined,
              WebkitBoxOrient: key === 'supporting' && condition === '3+' ? 'vertical' : undefined,
              textOverflow: 'ellipsis',
              whiteSpace: key === 'supporting' && condition === '3+' ? 'normal' : 'nowrap'
            }}>{text}</span>
          ))}
        </div>

        {trailingSupportingText && (
          <span data-m3-line="trailing-supporting" style={{
            ...ts.labelSmall, letterSpacing: m.trailingTracking,
            fontWeight: ts.fontWeightMedium, color: subInk,
            flexShrink: 0, textAlign: 'right', whiteSpace: 'nowrap',
            /* Its own track, and it follows the trailing control's alignment rule (#251) rather than the
               headline's — the two read as one trailing group in the kit's renders. */
            gridColumn: 3,
            gridRow: '1 / -1',
            alignSelf: topAligned ? 'start' : 'center'
          }}>{trailingSupportingText}</span>
        )}

        {trailing !== 'none' && (
          <div ref={trailingRef} data-m3-trailing-slot={trailing} style={{
            flexShrink: 0, display: 'grid', placeItems: 'center', overflow: 'visible',
            /* The trailing icon does NOT follow the headline (#251): it centres on the row at 1-line and
               2-line, and sits at the top at 3-line — measured at 28 dp of a 56 dp row and 16 dp of an
               88 dp row in the kit's own renders. */
            ...(CONTROL_SLOT[trailing] || null),
            gridColumn: 4,
            /* Spans every text row and centres on the whole block at 1/2-line, tops at 3-line (#251). */
            gridRow: '1 / -1',
            alignSelf: topAligned ? 'start' : 'center'
          }}
            aria-hidden={rowOwnsSelection ? 'true' : undefined}>
            <LeadingSlot kind={trailing} checked={selected} disabled={disabled} thumbnailSrc={thumbnailSrc} iconName={trailingIcon}
              slotContent={trailingSlotContent} expanded={expanded} onToggle={onToggle} text={trailingText} />
          </div>
        )}
      </div>

      {/* The primitive, not a hand-rolled ring (#224 → M3FocusRing). Inset so it reads inside the row's
          own bounds rather than colliding with the neighbouring row's edge. `over` follows the row's
          ACTUAL fill (#268): a selected row is tertiary-container, so the ring takes
          on-tertiary-container — `over="surface"` there gave 1.61:1 in light high contrast. */}
      <M3FocusRing visible={live === 'focused' && interactive} inset={sp[1] / 2}
        radius={theme.m3.shape.extraSmall} over={selected ? 'tertiaryContainer' : 'surface'} width={sp[1] * 0.75} />
      {/* The divider is drawn INSIDE the row's box, not stacked below it: as a sibling it added its
          1 dp to the row's height (56 → 57), which is a fidelity error the kit does not have. */}
      {showDivider && (
        <div role="presentation" style={{
          position: 'absolute', left: 0, right: 0, bottom: 0,
          height: m.dividerHeight, backgroundColor: v.outlineVariant, pointerEvents: 'none'
        }} />
      )}
    </div>
  );
}

export default M3ListItem;
