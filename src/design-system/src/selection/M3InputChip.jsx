import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { CHIP_MEASURED } from './M3SuggestionChip.jsx';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3InputChip — Chips set 4 of 5. Target VERIFIED IN THE .fig FIRST (frame node 53923:27888):
   all 48 variant names read — Configuration(3) × State(4) × Selected(2) × Show closing icon(2).

   ⚠ The 48 is a DIFFERENT SHAPE than our own Phase-3 doc claimed (#158). chips.md said
   "configuration (6) × selected × 4 states"; the file says three configurations with the closing
   icon as its own boolean. Same product, different axes — and the axes are what a component's API
   has to mirror, so this matters more than the total.

   States: enabled · hovered · focused · dragged. **No pressed, no disabled** — the kit ships
   neither (already recorded as #70). An input chip is a value, not a command: there is nothing to
   press, and a value you cannot remove should not be rendered at all.

   Measured geometry (all four widths transcribed from the file, not derived):
     label only        close=false  59 × 32   r 8    pad 6/16
     label only        close=true   81 × 32   r 8    pad 6 8 6 12
     leading icon      close=false  81 × 32   r 8    pad 6 12 6 8
     leading icon      close=true  103 × 32   r 8    pad 6 8 6 8
     avatar            close=false  83 × 32   r 30   pad 4 12 4 4
     avatar            close=true  105 × 32   r 30   pad 4 8 4 4
   gap 8 · leading icon 18 · avatar 24 · close 18 · label labelLarge.

   #159 — the avatar configuration is drawn at **radius 30**, not 8. Not drift: a 24 dp round avatar
   inset 4 dp needs a container that curves with it. Kept as measured, exposed as CHIP_MEASURED-style
   data rather than a magic number at the call site.

   Selected: secondary-container fill AND the outline goes away. Unselected: no fill, 1 dp
   outline-variant. Same pairing as the suggestion chip.

   ⚠ THE REMOVE CONTROL IS A SEPARATE FOCUSABLE BUTTON, not decoration on the chip body. It is the
   only thing an input chip is really for, and it is the part a keyboard user must be able to reach:
     · its own 48 dp target, overflowing the 32 dp visual exactly as the body's does (#68)
     · its own accessible name, which MUST include the value — "Remove Priya Patel", never "Remove"
     · its own focus ring, and it stops the click from reaching the body
   Both controls are measured and audited independently in the proof.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* Widths and radii read from the file. Two shapes, six widths — none of them derivable. */
export const INPUT_CHIP_MEASURED = {
  width: {
    'label-only': { false: 59, true: 81 },
    'leading-icon': { false: 81, true: 103 },
    avatar: { false: 83, true: 105 }
  },
  radius: { 'label-only': 8, 'leading-icon': 8, avatar: 30 },
  avatarSize: 24,
  /* Both 18 in the file. The leading glyph is NOT the suggestion chip's slot size — using that
     shared constant rendered it 16 and made every leading-icon variant 2 px narrow, which the
     chrome-width check caught and a total-width check would have written off as a font difference. */
  leadingSize: 18,
  closeSize: 18
};

export function M3InputChip({
  configuration = 'label-only',
  state = 'enabled',
  selected = false,
  showClosingIcon = true,
  label = 'Label',
  value,
  icon = 'LocalTaxi',
  avatarSrc,
  avatarMonogram = 'A',
  onRemove,
  onClick,
  bare = false,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, st = theme.m3.state, v = theme.vars.palette.m3;
  const hc = !!theme.m3.highContrast;
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  const live = state !== 'enabled' ? state : focused ? 'focused' : hovered ? 'hovered' : 'enabled';
  const dragged = live === 'dragged';
  const named = value || label;

  const container = selected ? v.secondaryContainer : 'transparent';
  const ink = selected ? v.onSecondaryContainer : v.onSurfaceVariant;
  /* #60 class — outline-variant measures 1.62:1, so an unselected chip's only delimiter is promoted
     to `outline` in high contrast. Selection removes the stroke entirely, as the file draws it. */
  const strokeRole = hc ? v.outline : v.outlineVariant;
  const layer = stateLayerColor(ink, stateOpacity(live, st));

  const radius = INPUT_CHIP_MEASURED.radius[configuration];
  const closeBox = sp[12];

  const bodyStyle = {
    position: 'relative',
    boxSizing: 'border-box',
    height: CHIP_MEASURED.height,
    display: 'inline-flex',
    alignItems: 'center',
    gap: sp[2],
    paddingBlock: configuration === 'avatar' ? sp[1] : CHIP_MEASURED.padBlock,
    paddingLeft: configuration === 'avatar' ? sp[1] : configuration === 'leading-icon' ? sp[2] : sp[3],
    paddingRight: showClosingIcon ? sp[2] : sp[3],
    borderRadius: radius,
    backgroundColor: container,
    backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
    color: ink,
    boxShadow: selected
      ? (dragged ? theme.shadows[3] : 'none')
      : 'inset 0 0 0 ' + sp[1] / 4 + 'px ' + strokeRole + (dragged ? ', ' + theme.shadows[3] : ''),
    outline: live === 'focused' ? sp[3] / 4 + 'px solid ' + v.secondary : 'none',
    outlineOffset: sp[1] / 2,
    cursor: 'pointer',
    transition: effectsTransition(theme, 'background-color')
  };

  const body = (
    <span
      role="button"
      tabIndex={0}
      aria-label={named}
      /* The kit renders a distinct Selected state, so assistive tech must be able to perceive it —
         a rendered selection that only sighted users can see is precisely #148. `aria-pressed` is
         the only ARIA state that fits: there is no "selected value" role for a chip. */
      aria-pressed={selected}
      data-m3-chip="input"
      data-m3-role="value"
      data-m3-config={configuration}
      data-m3-state={state}
      data-m3-selected={String(selected)}
      data-m3-close={String(showClosingIcon)}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setFocused(true); }}
      onBlur={() => setFocused(false)}
      onClick={onClick}
      style={bodyStyle}
    >
      {configuration === 'avatar' && (
        <span
          data-m3-slot="avatar"
          style={{
            width: INPUT_CHIP_MEASURED.avatarSize,
            height: INPUT_CHIP_MEASURED.avatarSize,
            flexShrink: 0,
            borderRadius: theme.m3.shape.full,
            overflow: 'hidden',
            display: 'grid',
            placeItems: 'center',
            backgroundColor: v.onSurfaceVariant,
            color: v.surface
          }}
        >
          {avatarSrc
            ? <img src={avatarSrc} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            : <span style={{ ...theme.typography.labelSmall, userSelect: 'none' }}>{avatarMonogram}</span>}
        </span>
      )}
      {configuration === 'leading-icon' && (
        <M3Icon name={icon} size={INPUT_CHIP_MEASURED.leadingSize} data-m3-slot="icon" />
      )}
      <span data-m3-label="true" style={{ ...theme.typography.labelLarge, whiteSpace: 'nowrap' }}>{label}</span>
      {showClosingIcon && (
        /* Reserved inside the body so the measured width matches the file; the interactive control
           is the sibling button below, positioned over this space. Drawing it here and handling it
           there would be two sources of truth, so this slot draws nothing. */
        <span aria-hidden="true" style={{ width: INPUT_CHIP_MEASURED.closeSize, height: INPUT_CHIP_MEASURED.closeSize, flexShrink: 0 }} />
      )}
    </span>
  );

  const removeButton = showClosingIcon && (
    <button
      type="button"
      aria-label={'Remove ' + named}
      title={'Remove ' + named}
      data-m3-chip-remove="true"
      data-m3-state={state}
      onClick={(e) => { e.stopPropagation(); if (onRemove) onRemove(); }}
      style={{
        position: 'absolute',
        right: 0,
        top: '50%',
        transform: 'translateY(-50%)',
        /* #68 — its own 48 dp target, centred on the 18 dp glyph. The body's target box and this
           one overlap; the remove control wins where they do, which is why it is a real sibling
           rather than a child of the body. */
        width: closeBox,
        height: closeBox,
        marginRight: -(closeBox - INPUT_CHIP_MEASURED.closeSize - sp[2]) / 2,
        appearance: 'none',
        border: 'none',
        background: 'transparent',
        padding: 0,
        display: 'grid',
        placeItems: 'center',
        color: 'inherit',
        cursor: 'pointer',
        borderRadius: theme.m3.shape.full
      }}
    >
      <M3Icon name="Close" size={INPUT_CHIP_MEASURED.closeSize} data-m3-slot="close" />
    </button>
  );

  const inner = (
    <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', color: ink }}>
      {body}
      {removeButton}
    </span>
  );

  if (bare) return <span style={style} {...rest}>{inner}</span>;

  return (
    <span
      data-m3-target="chip"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: sp[12],
        paddingBlock: (sp[12] - CHIP_MEASURED.height) / 2,
        ...style
      }}
      {...rest}
    >
      {inner}
    </span>
  );
}

export default M3InputChip;
