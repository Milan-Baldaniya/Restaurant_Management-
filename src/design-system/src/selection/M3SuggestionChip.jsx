import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3SuggestionChip — Chips set 1 of 5.
   .fig frame "Suggestion chip", node 53923:28679 — target VERIFIED before building:
     Style(Elevated | Outlined) × State(Enabled|Hovered|Focused|Pressed|Dragged|Disabled)
     × Selected(true|false) × Show icon(true|false) = 2 × 6 × 2 × 2 = **48**. Seed agrees.

   Measured from the frame, every variant read rather than sampled:
     container      h 32 · r 8 · pad 6/16 (left 8 with icon) · gap 8 · icon 18 · label 14/20 w500
     elevated       unselected surface-container-low + level-1 shadow
     outlined       unselected NO fill + inset 1 px outline-variant
     BOTH styles    selected → secondary-container, and the OUTLINED STROKE DISAPPEARS
     disabled       on-surface-variant @ 12% container, no shadow, 38% content
     dragged        level-3 shadow + 16% state layer

   #68 — the 32 dp height is a PROPORTION, not the touch target. A chip has no label row to grow
   into (unlike checkbox/radio), so the target is a transparent 48 dp box centred on the 32 dp
   visual. `bare` opts out ONLY for a chip already inside a ≥48 dp row.

   #69 — radius 8 here. The kit drifts to 4 on some unselected outlined bodies elsewhere; 8 is what
   every suggestion-chip body carries and what M3 specifies (small).

   #71 — chips shipped fully baked (`rgb(232,222,248)`, `rgb(247,242,250)`, `rgba(73,69,79,0.12)`).
   Nothing here is a literal; the proof prints the resolved roles per mode so re-theming is shown.

   #153 — SELECTION IS CARRIED BY FILL ALONE. The kit ships no check glyph and no shape change:
   `Selected=True, Show icon=False` measures the same 67 × 32 box as unselected. `showSelectedCheck`
   restores the non-colour cue; it defaults to the kit's behaviour so fidelity is the default and
   the deviation is a decision the caller makes. See the proof's HC delta panel.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* The three dimensions with no token behind them, named once. */
export const CHIP_MEASURED = { height: 32, iconSize: 18, padBlock: 6 };

export function M3SuggestionChip({
  chipStyle = 'elevated',
  state = 'enabled',
  selected = false,
  showIcon = false,
  showSelectedCheck = false,
  icon = 'LocalTaxi',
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

  /* Container. Selected collapses both styles onto secondary-container — and takes the outlined
     stroke away with it, which is the file's real selection cue for that style. */
  const container = disabled
    ? stateLayerColor(v.onSurfaceVariant, st.disabledContainer)
    : selected ? v.secondaryContainer
    : elevated ? v.surfaceContainerLow
    : 'transparent';

  const ink = disabled
    ? stateLayerColor(v.onSurface, st.disabledContent)
    : selected ? v.onSecondaryContainer : v.onSurfaceVariant;

  /* #60 class: outline-variant measures 1.62:1. Kept at rest for fidelity, promoted to `outline`
     in high contrast where a sub-3:1 edge is the only delimiter an outlined chip has. */
  const strokeRole = hc ? v.outline : v.outlineVariant;
  const stroke = outlined && !selected && !disabled ? strokeRole : null;

  /* Elevated rests at level 1; dragged lifts to 3. Disabled flattens. HC zeroes every shadow, so
     the standing hairline rule supplies the separator instead. */
  const level = disabled ? 0 : elevated ? (live === 'dragged' ? 3 : 1) : 0;
  const hcHairline = elevated && hc && !disabled;

  const layer = stateLayerColor(ink, disabled ? 0 : stateOpacity(live, st));
  /* #153 — selection is fill-only in the kit, and disabled collapses BOTH fills onto the same
     neutral, so a disabled selected chip is pixel-identical to a disabled unselected one. That
     breaks the binding never-colour-alone rule (#101 / #147), so the check is applied automatically
     in exactly that case. Enabled states keep the kit's rendering byte-for-byte; `showSelectedCheck`
     opts the rest in. */
  const showCheck = selected && (showSelectedCheck || disabled);
  const hasLeading = showIcon || showCheck;

  const visual = (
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
        paddingInlineEnd: sp[4],
        borderRadius: sh.small,
        backgroundColor: container,
        backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
        color: ink,
        /* The focus ring hugs the CHIP, not the invisible 48 dp target box around it. Putting it on
           the target would draw a ring in empty space — and it also hid the chip's real fill from
           the semantics audit, which reads the first painted node it finds. */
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
          <M3Icon name={showCheck ? 'Check' : icon} size={CHIP_MEASURED.iconSize} />
        </span>
      )}
      <span style={{ ...theme.typography.labelLarge, whiteSpace: 'nowrap' }}>{children || label}</span>
    </span>
  );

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
      data-m3-chip="suggestion"
      data-m3-chip-style={chipStyle}
      data-m3-state={state}
      data-m3-selected={String(selected)}
      data-m3-icon={String(showIcon)}
      style={{
        appearance: 'none',
        border: 'none',
        background: 'none',
        padding: 0,
        margin: 0,
        /* #68 — transparent 48 dp target around the 32 dp visual. */
        minHeight: bare ? undefined : sp[12],
        display: 'inline-flex',
        alignItems: 'center',
        cursor: disabled ? 'not-allowed' : 'pointer',
        outline: 'none',
        ...style
      }}
      {...rest}
    >
      {visual}
    </button>
  );
}

export default M3SuggestionChip;
