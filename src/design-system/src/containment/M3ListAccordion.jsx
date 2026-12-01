import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3FocusRing, useFocusRing } from '../foundations/M3FocusRing.jsx';
import { M3ListItem } from './M3ListItem.jsx';
import { M3AccordionButtonVisual, ACCORDION_BUTTON_MEASURED } from './M3ListAccordionButton.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3ListAccordion — the list's disclosure row.
   TARGET VERIFIED AGAINST THE .fig FIRST: **2** — `Accordion=Collapsed` (59106:13317) and
   `Accordion=Expanded` (59106:13319). Confirms the seed's |2|.

   #270 — THE KIT'S "EXPANDED" DOES NOT CONTAIN THE DISCLOSED CONTENT. Both symbols are 280 × **52**
   header rows over the same `List item` instance; Expanded differs in exactly two ways — it carries a
   fill, and it adds an `accordionButttonSlot` (Collapse) beside the trailing Accordion button (Expand).
   There is no region, no revealed body, no height change. The revealed content is composed at the LIST
   level (`TypeExpandableMultiLine*` stacks these rows), not inside the accordion symbol.
   So the region below is OUR contract, not a transcription: it is what `aria-expanded` must point at for
   the disclosure to be real, and it is labelled as such rather than claimed as measured (#178).

   #271 — THE EXPANDED FILL IS BAKED WHITE, AND WHITE IS A TOKEN HERE. The file sets
   `stateLayerFill: "rgb(255,255,255)"` on the expanded row (and the section frame repeats it as
   `listItemStyle.backgroundColor`). Pure white is not a literal we ship (#49/#135) — but in the light
   scheme `surface-container-lowest` IS #FFFFFF, so that role is the exact token equivalent, and unlike
   the literal it re-themes (dark #0F0D13). Transcribed as the token.

   GEOMETRY: the file pins height 52 on the instance. Per #87 and #58 that is the SPECIMEN's height, not
   a constraint — the row sizes from its content with the 48 dp floor, and 52 is recorded below.

   SEMANTICS: the header IS a `<button>` carrying `aria-expanded` + `aria-controls`; the region is a
   `role="region"` labelled by it. Enter and Space work without extra handling because it is a real
   button. The chevron glyph flips with the state (#101's principle: the state is carried by shape, not
   by colour alone), and it is `aria-hidden` — the button's own name and state already say everything.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const ACCORDION_MEASURED = {
  specimenWidth: 280,   // the file's specimen, not a constraint (#58)
  specimenHeight: 52,   // pinned on the instance; the row keeps the 48 dp floor instead (#87)
  buttonWidth: 32       // the accordion button is 32 × 40 with a 20 dp glyph (59106:13415)
};

export const ACCORDION_VARIANTS = [
  ['13317', false],
  ['13319', true]
];

let seq = 0;

export function M3ListAccordion({
  expanded = false,
  state = 'enabled',
  headlineText = 'List item',
  supportingLineText,
  supportingText = false,
  detailText = 'Disclosed content. The kit\u2019s accordion symbols carry no region — this is the library\u2019s contract (#270).',
  children,
  leading = 'icon',
  node,
  id,
  onToggle,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, v = theme.vars.palette.m3;
  const [open, setOpen] = React.useState(expanded);
  React.useEffect(() => { setOpen(expanded); }, [expanded]);
  const uid = React.useMemo(() => id || 'm3-accordion-' + (++seq), [id]);
  const headerId = uid + '-header';
  const regionId = uid + '-region';
  const disabled = state === 'disabled';
  /* The primitive's state half, so the ring comes WITH interactivity and cannot be authored missing
     (#224); `state` pins it for a spec sheet without faking a real focus. */
  const focus = useFocusRing(state);

  const toggle = () => {
    if (disabled) return;
    setOpen((o) => { if (onToggle) onToggle(!o); return !o; });
  };

  return (
    <div
      data-m3-accordion={node || (open ? 'expanded' : 'collapsed')}
      data-m3-expanded={String(open)}
      data-m3-state={state}
      style={{
        boxSizing: 'border-box',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        /* #271 — the file's baked white, as the role that equals it and re-themes. */
        backgroundColor: open ? v.surfaceContainerLowest : 'transparent',
        ...style
      }}
      {...rest}
    >
      <button
        type="button"
        id={headerId}
        aria-expanded={open}
        aria-controls={regionId}
        disabled={disabled}
        onClick={toggle}
        {...focus.handlers}
        data-m3-disclosure={open ? 'expanded' : 'collapsed'}
        style={{
          appearance: 'none', border: 'none', background: 'none', margin: 0, padding: 0,
          width: '100%', display: 'flex', alignItems: 'center', position: 'relative',
          color: 'inherit', font: 'inherit', textAlign: 'start',
          cursor: disabled ? 'not-allowed' : 'pointer'
        }}
      >
        <span style={{ flexGrow: 1, minWidth: 0 }}>
          <M3ListItem
            condition={supportingText ? '2' : '1'}
            leading={leading}
            trailing="none"
            supportingText={supportingText}
            headlineText={headlineText}
            supportingLineText={supportingLineText}
            state={state}
            selectionOwner="none"
            interactive={false}
            style={{ backgroundColor: 'transparent' }}
          />
        </span>
        {/* The file's trailing Accordion button (59106:13374 → 13415): a **32 × 40** pill, radius 60, with
            a **20 dp** glyph — not a 48 dp icon button. The glyph is the kit's own `KeyboardArrowDown`,
            flipping to `KeyboardArrowUp` when open, so the state is carried by SHAPE and survives forced
            colours (#101). I first wrote `ExpandMore`/`ExpandLess`, which exist in neither the kit's map
            nor the file — a glyph name has to come from the file too (#178 / G7). */}
        {/* The file's trailing Accordion button (59106:13374 → 13415…13444), drawn by the ONE shared
            implementation — M3AccordionButtonVisual — since this header is already the <button> and
            nesting another would be invalid HTML (the delegation the ledger queued, 2026-08-15). The
            glyph pair keyboard_arrow_down / keyboard_arrow_up flips with the state, so the state is
            carried by SHAPE and survives forced colours (#101). */}
        <M3AccordionButtonVisual type={open ? 'collapse' : 'expand'} state={focus.visible ? 'focused' : 'enabled'} disabled={disabled} />
        <M3FocusRing visible={focus.visible} inset={sp[1] / 2}
          radius={theme.m3.shape.extraSmall} over={open ? 'surfaceVariant' : 'surface'} width={sp[1] * 0.75} />
      </button>

      <div
        id={regionId}
        role="region"
        aria-labelledby={headerId}
        hidden={!open}
        data-m3-region={open ? 'open' : 'closed'}
        style={{
          paddingInline: sp[4],
          paddingBlock: open ? sp[3] : 0,
          color: v.onSurfaceVariant
        }}
      >
        {children || (
          <span style={{ ...theme.typography.bodyMedium }}>{detailText}</span>
        )}
      </div>
    </div>
  );
}

export default M3ListAccordion;
