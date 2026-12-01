import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { CHIP_MEASURED } from './M3SuggestionChip.jsx';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3AssistiveChip — Chips set 3 of 5.
   .fig nodes 53923:28090–28267 — target VERIFIED before building:
     Style(Elevated | Outlined) × Configuration(Label only | Label & icon | Label & favicon |
     Label & brand icon) × State(Enabled|Hovered|Focused|Pressed|Dragged|Disabled) = 2 × 4 × 6 = **48**.
   Seed agrees. **There is no Selected axis anywhere in the set** — the file itself corroborates that
   an assistive chip is an ACTION, not a toggle. Suggestion and Filter both carry `Selected=…` in
   every variant name; these 48 carry none.

   Semantics follow from that: `role="button"` with `aria-disabled`, and **never `aria-pressed`**.
   A toggle attribute on an action lies to assistive technology exactly the way #148 did.

   Measured (label-only 53923:28264 / 28267, icon-bearing 53923:28244 / 28248):
     label only         67 × 32 · pad 6/16 · r 8
     any leading slot   85 × 32 · pad 6/16/6/8 · gap 8 · slot 18 · r 8
     elevated           surface-container-low + level-1 shadow · outlined  inset 1 px outline-variant
     disabled           on-surface-variant @ 12%, no shadow, 38% content
     dragged            level-3 shadow + 16% layer

   THREE KINDS OF LEADING CONTENT, and only one of them is a token (#156):
     `icon`    — a Material glyph in `currentColor`. Re-themes. Tokenised.
     `favicon` — a real bitmap (the kit ships Netflix's mark, copied verbatim to assets/).
     `brand`   — brand artwork the LIBRARY DOES NOT SHIP: an 18 dp reserved slot the consumer fills.
   Favicon and brand icon are **content, not chrome**: they must NOT re-theme, because a brand mark
   that changes colour with the app's scheme is no longer that brand's mark. They are slots the
   caller fills, defaulting to the kit's own artwork. The zero-literal rule governs chrome; artwork
   is supplied as an asset, never as inline colour in this file.

   #68 — 32 dp is a proportion; the transparent 48 dp target box wraps the visual. `bare` opts out
   only inside an already-48 dp row.  #71 — chips shipped fully baked; nothing here is a literal.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* Widths measured in the .fig, per configuration. The audit asserts against these. */
export const ASSISTIVE_MEASURED = { widthLabelOnly: 67, widthWithSlot: 85, slotSize: 18 };

const FAVICON_SRC = './assets/chip-favicon-netflix.png';

/* BRAND SLOT — deliberately a RESERVED PLACEHOLDER, not artwork (#156).
   The kit fills this with a made-up "Colourful logo": an 18 dp disc of six colour bands under a
   circular mask, composed from six separate nodes. Two reasons this library does not ship it:
   (1) redrawing brand artwork as an approximation is forbidden, and the extraction has no composed
   asset to copy — only one band of the six; (2) a design system must not ship a third party's mark
   as a component default. So the slot reserves exactly the 18 dp the kit reserves and renders a
   neutral, obviously-empty disc until the CONSUMER supplies their own mark.
   Geometry stays faithful; the artwork is the consumer's to supply. */
function BrandSlotPlaceholder({ size, theme }) {
  const v = theme.vars.palette.m3;
  return (
    <span
      data-m3-chip-brand="placeholder"
      title="Brand mark slot — pass brandIcon"
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: "50%",
        display: "block",
        boxSizing: "border-box",
        backgroundColor: v.surfaceContainerHighest,
        border: "1px dashed " + v.outline
      }}
    />
  );
}

export function M3AssistiveChip({
  chipStyle = 'elevated',
  configuration = 'label-only',
  state = 'enabled',
  icon = 'LocalTaxi',
  faviconSrc = FAVICON_SRC,
  brandSrc,
  favicon,
  brandIcon,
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

  const container = disabled
    ? stateLayerColor(v.onSurfaceVariant, st.disabledContainer)
    : elevated ? v.surfaceContainerLow
    : 'transparent';

  const ink = disabled
    ? stateLayerColor(v.onSurface, st.disabledContent)
    : v.onSurfaceVariant;

  /* #60 class — outline-variant is 1.62:1; promoted to `outline` in HC where the edge is the only
     delimiter an outlined chip has. Measured: the kit KEEPS a 12% stroke when outlined+disabled. */
  const strokeRole = hc ? v.outline : v.outlineVariant;
  const stroke = outlined
    ? (disabled ? stateLayerColor(v.onSurface, st.disabledContainer) : strokeRole)
    : null;

  const level = disabled ? 0 : elevated ? (live === 'dragged' ? 3 : 1) : 0;
  const hcHairline = elevated && hc && !disabled;
  const layer = stateLayerColor(ink, disabled ? 0 : stateOpacity(live, st));

  const hasSlot = configuration !== 'label-only';

  let slot = null;
  if (configuration === 'icon') {
    slot = <M3Icon name={icon} size={ASSISTIVE_MEASURED.slotSize} />;
  } else if (configuration === 'favicon') {
    slot = favicon || (
      <span
        data-m3-chip-favicon="true"
        style={{
          width: ASSISTIVE_MEASURED.slotSize,
          height: ASSISTIVE_MEASURED.slotSize,
          flexShrink: 0,
          display: 'block',
          borderRadius: sh.extraSmall,
          overflow: 'hidden',
          backgroundColor: v.inverseSurface,
          backgroundImage: 'url(' + faviconSrc + ')',
          backgroundSize: '60%',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      />
    );
  } else if (configuration === 'brand') {
    slot = brandIcon || (brandSrc
      ? <span data-m3-chip-brand="supplied" style={{ width: ASSISTIVE_MEASURED.slotSize, height: ASSISTIVE_MEASURED.slotSize, flexShrink: 0, borderRadius: "50%", overflow: "hidden", display: "block", backgroundImage: "url(" + brandSrc + ")", backgroundSize: "cover", backgroundPosition: "center" }} />
      : <BrandSlotPlaceholder size={ASSISTIVE_MEASURED.slotSize} theme={theme} />);
  }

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
        paddingInlineStart: hasSlot ? sp[2] : sp[4],
        paddingInlineEnd: sp[4],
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
      {hasSlot && (
        <span data-m3-chip-leading={configuration} style={{ display: 'flex', flexShrink: 0, opacity: disabled ? st.disabledContent : 1 }}>
          {slot}
        </span>
      )}
      <span style={{ ...theme.typography.labelLarge, whiteSpace: 'nowrap' }}>{children || label}</span>
    </span>
  );

  return (
    <button
      type="button"
      /* An assistive chip performs an action. No aria-pressed, no aria-checked — the kit has no
         Selected axis and inventing one would be a #148-class lie. */
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onClick={onClick}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setFocused(true); }}
      onBlur={() => setFocused(false)}
      data-m3-role="action"
      data-m3-chip="assistive"
      data-m3-chip-style={chipStyle}
      data-m3-configuration={configuration}
      data-m3-state={state}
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
      {visual}
    </button>
  );
}

export default M3AssistiveChip;
