import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { CHIP_MEASURED } from './M3SuggestionChip.jsx';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3FilterChip — Chips set 2 of 5.
   .fig frame "Filter chip", node 53923:28270 — target VERIFIED before building by reading all 96
   variant names: Style(2) × Configuration(Label only | Label & leading icon) × State(6)
   × Selected(2) × Show trailing icon(2) = **96**. Seed agrees.

   Measured from the frame:
     container    h 32 · r 8 · gap 8 · glyphs 18 · label 14/20 w500 (labelLarge)
     padding      16 on a text-adjacent edge, 8 on a glyph-adjacent edge
     widths       67 label only · 85 one glyph · 103 both glyphs
     elevated     unselected surface-container-low + level-1 shadow
     outlined     unselected NO fill + inset 1 px outline-variant
     BOTH         selected → secondary-container, and the outlined stroke DISAPPEARS
     disabled     outlined keeps a 12% on-surface-variant stroke, no fill; elevated flattens

   THE DIFFERENCE FROM #153: the filter chip carries a real non-colour selection cue of its own.
   Every `Selected=True` body in the kit renders `Check` in the leading slot — replacing the
   `LocalTaxi` leading icon when the configuration has one, and appearing where there was none when
   it does not (label-only selected measures 85, not 67). So unlike the suggestion chip, no
   deviation is needed: selection is legible in high contrast and under forced-colors as shipped.

   Trailing glyph is `ArrowDropDown` — the filter chip that opens a menu of options.

   #68 — 32 dp is a proportion; the target is a transparent 48 dp box around the visual.
   #69 — radius 8 on every filter-chip body.
   #71 — chips shipped fully baked; nothing here is a literal.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* Widths measured in the frame, keyed by which glyph slots are filled. Used by the proof to check
   width against the file — height alone passed a matrix that was 26 px wrong (#155). */
export const FILTER_CHIP_WIDTHS = { none: 67, one: 85, both: 103 };

export function M3FilterChip({
  chipStyle = 'elevated',
  configuration = 'label-only',
  state = 'enabled',
  selected = false,
  showTrailingIcon = false,
  icon = 'LocalTaxi',
  trailingIcon = 'ArrowDropDown',
  label = 'Label',
  bare = false,
  onClick,
  style,
  children,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, sh = theme.m3.shape, st = theme.m3.state;
  const v = theme.vars.palette.m3;
  const hc = !!theme.m3.highContrast;

  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  const disabled = state === 'disabled';
  const live = state !== 'enabled' ? state
    : pressed ? 'pressed' : focused ? 'focused' : hovered ? 'hovered' : 'enabled';

  const outlined = chipStyle === 'outlined';
  const elevated = !outlined;
  const hasLeadingIcon = configuration === 'label-leading-icon';
  /* Selection puts Check in the leading slot — the kit's own cue, present in all 48 selected bodies. */
  const hasLeading = selected || hasLeadingIcon;

  const container = disabled
    ? (outlined ? 'transparent' : stateLayerColor(v.onSurfaceVariant, st.disabledContainer))
    : selected ? v.secondaryContainer
    : elevated ? v.surfaceContainerLow
    : 'transparent';

  const ink = disabled
    ? stateLayerColor(v.onSurface, st.disabledContent)
    : selected ? v.onSecondaryContainer : v.onSurfaceVariant;

  /* #60 class: outline-variant measures 1.62:1 — kept at rest for fidelity, promoted to `outline`
     in high contrast where the edge is an outlined chip's only delimiter. Disabled keeps a stroke
     at the disabled-container opacity, which is what the file draws. */
  const stroke = !outlined || selected ? null
    : disabled ? stateLayerColor(v.onSurfaceVariant, st.disabledContainer)
    : hc ? v.outline : v.outlineVariant;

  const level = disabled ? 0 : elevated ? (live === 'dragged' ? 3 : 1) : 0;
  const hcHairline = elevated && hc && !disabled;
  const layer = stateLayerColor(ink, disabled ? 0 : stateOpacity(live, st));

  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setFocused(true); }}
      onBlur={() => setFocused(false)}
      data-m3-chip="filter"
      data-m3-chip-style={chipStyle}
      data-m3-configuration={configuration}
      data-m3-state={state}
      data-m3-selected={String(selected)}
      data-m3-trailing={String(showTrailingIcon)}
      style={{
        appearance: 'none',
        border: 'none',
        background: 'none',
        padding: 0,
        margin: 0,
        minHeight: bare ? undefined : sp[12],
        display: 'inline-flex',
        alignItems: 'center',
        cursor: disabled ? 'not-allowed' : 'pointer',
        outline: 'none',
        ...style
      }}
      {...rest}
    >
      <span
        data-m3-chip-visual="true"
        style={{
          boxSizing: 'border-box',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: sp[2],
          height: CHIP_MEASURED.height,
          paddingBlock: CHIP_MEASURED.padBlock,
          paddingInlineStart: hasLeading ? sp[2] : sp[4],
          paddingInlineEnd: showTrailingIcon ? sp[2] : sp[4],
          borderRadius: sh.small,
          backgroundColor: container,
          backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
          color: ink,
          outline: live === 'focused' ? sp[3] / 4 + 'px solid ' + v.secondary : 'none',
          outlineOffset: sp[1] / 2,
          boxShadow: [
            stroke ? 'inset 0 0 0 ' + sp[1] / 4 + 'px ' + stroke : null,
            hcHairline ? 'inset 0 0 0 ' + sp[1] / 4 + 'px ' + v.outline : null,
            level ? theme.shadows[level] : null
          ].filter(Boolean).join(', ') || 'none',
          transition: effectsTransition(theme, 'background-color')
        }}
      >
        {hasLeading && (
          <span data-m3-chip-leading="true" style={{ display: 'flex', flexShrink: 0 }}>
            <M3Icon name={selected ? 'Check' : icon} size={CHIP_MEASURED.iconSize} />
          </span>
        )}
        <span style={{ ...theme.typography.labelLarge, whiteSpace: 'nowrap' }}>{children || label}</span>
        {showTrailingIcon && (
          <span data-m3-chip-trailing="true" style={{ display: 'flex', flexShrink: 0 }}>
            <M3Icon name={trailingIcon} size={CHIP_MEASURED.iconSize} />
          </span>
        )}
      </span>
    </button>
  );
}

export default M3FilterChip;
