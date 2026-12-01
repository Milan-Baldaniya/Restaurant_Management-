import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3FocusRing } from '../foundations/M3FocusRing.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3ListAccordionButton — the list row's disclosure affordance.
   TARGET VERIFIED AGAINST THE .fig FIRST: **8** symbols, 59106:13415…13444, axes
   `Type` = Expand/Collapse × `State` = Enabled/Hovered/Focused/Pressed. Consumed by the trailing
   building block `Type=Accordion button` (59106:13374, a 32 × 40 frame holding the Enabled Expand),
   and by `M3ListAccordion` / `M3List`'s expandable rows.

   GEOMETRY (from 13415/13432): frame 32 × 40, radius 60, clipping · content 32 × 32, radius 100,
   holding the state layer and a 20 × 20 chevron.
   GLYPHS (G7 — names read from the file, never guessed): Expand → `keyboard_arrow_down`,
   Collapse → `keyboard_arrow_up`. Two glyphs, not one rotated.
   COLOUR: Expand sits on `surface` (the file's rgb(254,247,255)); Collapse fills `surface-container`
   (rgb(243,237,247)) — the fill IS the expanded signal. Chevron: the file paints rgb(68,71,70),
   this theme's `on-surface-variant` role. States are the library's verified state layer on the 32 × 32
   content circle; Focused additionally draws the M3FocusRing (#171 — a focus indicator is not optional).

   SEMANTICS: a real <button> with `aria-expanded` — Collapse means "currently expanded". The chevron
   is aria-hidden; the accessible name defaults to Expand/Collapse and is overridable.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const ACCORDION_BUTTON_MEASURED = {
  frame: { w: 32, h: 40, r: 60 },
  content: { size: 32, r: 100 },
  icon: 20,
  glyph: { expand: 'KeyboardArrowDown', collapse: 'KeyboardArrowUp' },
  nodes: {
    expand: { enabled: '59106:13415', hovered: '59106:13419', focused: '59106:13423', pressed: '59106:13427' },
    collapse: { enabled: '59106:13432', hovered: '59106:13436', focused: '59106:13440', pressed: '59106:13444' }
  }
};

export const ACCORDION_BUTTON_VARIANTS = [];
['expand', 'collapse'].forEach((t) => ['enabled', 'hovered', 'focused', 'pressed'].forEach((s) =>
  ACCORDION_BUTTON_VARIANTS.push({ node: ACCORDION_BUTTON_MEASURED.nodes[t][s], type: t, state: s })));

/* The VISUAL, shared — the single drawing of the 32 × 40 affordance. Exported so composers whose
   header is ALREADY a <button> (M3ListAccordion, M3List's expandable rows) render the same pixels
   without nesting a second button: one implementation, three call sites (the delegation the ledger
   queued). Renders aria-hidden; interactivity and aria-expanded belong to whoever owns the click. */
export function M3AccordionButtonVisual({ type = 'expand', state = 'enabled', disabled = false, style }) {
  const theme = useM3Theme();
  const st = theme.m3.state, v = theme.vars.palette.m3;
  const m = ACCORDION_BUTTON_MEASURED;
  const layer = state === 'enabled' || disabled ? 0 : stateOpacity(state, st);
  return (
    <span aria-hidden="true" data-m3-accordion-visual={type} data-m3-accordion-button={type} data-m3-state={state} style={{
      position: 'relative', boxSizing: 'border-box', width: m.frame.w, height: m.frame.h,
      borderRadius: m.frame.r, display: 'grid', placeItems: 'center', flexShrink: 0,
      backgroundColor: type === 'collapse' ? v.surfaceContainer : 'transparent',
      color: v.onSurfaceVariant,
      opacity: disabled ? st.disabledContent : 1, ...style
    }}>
      <span data-m3-content="" style={{
        position: 'relative', width: m.content.size, height: m.content.size, borderRadius: m.content.r,
        overflow: 'hidden', display: 'grid', placeItems: 'center'
      }}>
        <span data-m3-state-layer={state} style={{
          position: 'absolute', inset: 0, borderRadius: m.content.r,
          backgroundColor: stateLayerColor(v.onSurfaceVariant, layer), pointerEvents: 'none'
        }} />
        <M3Icon name={m.glyph[type]} size={m.icon} />
      </span>
    </span>
  );
}

export function M3ListAccordionButton({
  expanded = false,
  state,
  label,
  onToggle,
  node,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const st = theme.m3.state, v = theme.vars.palette.m3;
  const m = ACCORDION_BUTTON_MEASURED;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const pinned = state != null;
  const live = pinned ? state : pressed ? 'pressed' : focused ? 'focused' : hovered ? 'hovered' : 'enabled';
  const type = expanded ? 'collapse' : 'expand';
  return (
    <button
      type="button"
      aria-expanded={expanded ? 'true' : 'false'}
      aria-label={label || (expanded ? 'Collapse' : 'Expand')}
      onClick={onToggle}
      onMouseEnter={() => !pinned && setHovered(true)}
      onMouseLeave={() => !pinned && (setHovered(false), setPressed(false))}
      onMouseDown={() => !pinned && setPressed(true)}
      onMouseUp={() => !pinned && setPressed(false)}
      onFocus={() => !pinned && setFocused(true)}
      onBlur={() => !pinned && setFocused(false)}
      data-m3-accordion-button={type}
      data-m3-state={live}
      data-m3-node={node || m.nodes[type][live]}
      style={{
        position: 'relative', boxSizing: 'border-box', width: m.frame.w, height: m.frame.h,
        borderRadius: m.frame.r, overflow: 'visible', border: 'none', padding: 0, margin: 0,
        display: 'grid', placeItems: 'center', cursor: pinned ? undefined : 'pointer',
        backgroundColor: 'transparent',
        color: v.onSurfaceVariant, ...style
      }}
      {...rest}
    >
      <M3AccordionButtonVisual type={type} state={live} />
      {live === 'focused' && <M3FocusRing radius={m.frame.r} />}
    </button>
  );
}

export default M3ListAccordionButton;
