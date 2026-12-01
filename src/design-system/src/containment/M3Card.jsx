import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Card — Phase B component #4: CARDS. 27 of 27.

   Verified against the .fig BEFORE building (the #139 lesson). /Cards/components/ holds exactly 27:
     12 layout symbols — Style={Outlined,Elevated,Filled} × Layout={Slot,"Media & text"} × {stacked,
        horizontal}. The horizontal set is the `…2` suffix (`StyleElevatedLayoutSlot2`, 58710:12491).
     15 state symbols — StateX (outlined) · StateX2 (elevated) · StateX3 (filled) × 5 states.
   Extraction and file agree on the count. Geometry read from the file, not the doc.

   MEASURED (52346:27574 stacked, 52350:27877 horizontal, 52347:27855 states):
     radius 12 · header row 72 tall, padding 12/4/12/16 · header content 292 wide, avatar 40,
     text block 236, gap 16 · horizontal content padding 16, gap 16 · stacked frame 360 × 480 ·
     horizontal slot frame 360 × 80.
     outlined  surface            + inset 0 0 0 1px outline-variant
     elevated  surface-container-low + level 2
     filled    surface-container-highest, no edge

   RULINGS
   #58  360 × 480, the 236 dp text block and the 292 dp header row are PROPORTIONS. This component
        pins no width and no height: width comes from the grid column, height from content, and the
        media keeps the file's 360:188 ratio. The numbers survive as CARD_MEASURED, for reference.
   #59  pressed and dragged must NOT share one body. The file gives both `rgba(28,27,31,0.12)`, and
        the elevated dragged card actually SINKS — level 1 against enabled's level 2 (#142). Here
        dragged is the state token 16% at elevation LEVEL 5, pressed is 10% at resting elevation.
   #60  the outlined edge is `outline-variant` (1.62:1) and is never the sole delimiter — every
        variant also carries a fill difference. In high contrast the edge promotes to `outline`.
   Standing HC rule — elevated is shadow-separated, so it takes a 1 dp hairline in HC where the
   theme flattens shadow. Same rule as #39, #60, and the elevated button treatments.

   Content is SLOTS, not variants: media / avatar / headline / subhead / title / subtitle /
   supportingText / actions. A card with three actions is a screen (docs), so `actions` is rendered
   as given and not enumerated.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* The file's fixed frame, kept as reference values only — nothing here is applied as a width or a
   height. `mediaRatio` is the one that IS used: the media box holds it instead of pinning 188. */
export const CARD_MEASURED = {
  frame: { width: 360, stackedHeight: 480, horizontalSlotHeight: 80 },
  headerRow: { height: 72, contentWidth: 292, textWidth: 236 },
  mediaHeight: 188,
  mediaRatio: 360 / 188
};

/* Kit state-layer opacities differ per style family and disagree with the token scale — outlined
   hover is missing entirely (#141). This component uses the TOKEN scale for every style, so the
   families behave alike and dragged reads as dragged. */
function cardStateLayer(theme, state) {
  const st = theme.m3.state;
  if (state === 'hovered') return st.hover;
  if (state === 'focused') return st.focus;
  if (state === 'pressed') return st.pressed;
  if (state === 'dragged') return st.dragged;
  return 0;
}

function cardTreatment(theme, variant) {
  const v = theme.vars.palette.m3;
  if (variant === 'elevated') return { container: v.surfaceContainerLow, level: 2, edge: null };
  if (variant === 'filled') return { container: v.surfaceContainerHighest, level: 0, edge: null };
  return { container: v.surface, level: 0, edge: v.outlineVariant };
}

export function M3Card({
  variant = 'outlined',
  layout = 'stacked',
  content = 'media-text',
  state = 'enabled',
  interactive = false,
  headline = 'Header',
  subhead = 'Subhead',
  title = 'Title',
  subtitle = 'Subhead',
  supportingText = 'Explain more about the topic shown and how it could be useful to the user.',
  avatar,
  media,
  actions,
  showHeader = true,
  component = 'article',
  onClick,
  children,
  style: styleProp,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, sh = theme.m3.shape, ts = theme.typography;
  const v = theme.vars.palette.m3;
  const hc = !!theme.m3.highContrast;
  const treat = cardTreatment(theme, variant);

  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  const live = state !== 'enabled' ? state
    : pressed ? 'pressed' : focused ? 'focused' : hovered ? 'hovered' : 'enabled';
  const dragged = live === 'dragged';

  /* #59 — dragged lifts to level 5; every other state keeps the variant's resting elevation. */
  const level = dragged ? 5 : treat.level;
  const layer = stateLayerColor(v.onSurface, cardStateLayer(theme, live));

  /* #60 — outline-variant at rest, promoted to `outline` in HC where the variant role cannot
     clear ~3:1. Elevated gains a hairline in HC because its shadow is flattened there. */
  const edgeColor = treat.edge ? (hc ? v.outline : treat.edge) : (hc && treat.level ? v.outline : null);
  const Root = component;
  const horizontal = layout === 'horizontal';
  const slotOnly = content === 'slot';

  const mediaBox = media || (
    <div style={{
      width: '100%', height: '100%',
      backgroundColor: v.surfaceContainerHigh,
      display: 'grid', placeItems: 'center'
    }}>
      <span style={{ ...ts.labelMedium, color: v.onSurfaceVariant }}>Media</span>
    </div>
  );

  const header = showHeader && (
    <div style={{
      display: 'flex', alignItems: 'center', gap: sp[4],
      padding: horizontal ? 0 : sp[3] + 'px ' + sp[1] + 'px ' + sp[3] + 'px ' + sp[4] + 'px',
      minWidth: 0
    }}>
      <div style={{
        width: sp[10], height: sp[10], flexShrink: 0,
        borderRadius: sh.full, overflow: 'hidden',
        display: 'grid', placeItems: 'center',
        backgroundColor: v.primaryContainer, color: v.onPrimaryContainer
      }}>
        {avatar || <span style={{ ...ts.labelLarge }}>A</span>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: sp[1], minWidth: 0, flexGrow: 1 }}>
        <span style={{ ...ts.titleMedium, color: v.onSurface, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{headline}</span>
        <span style={{ ...ts.bodyMedium, color: v.onSurfaceVariant, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{subhead}</span>
      </div>
    </div>
  );

  const textBlock = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp[1], minWidth: 0 }}>
      <span style={{ ...ts.bodyLarge, color: v.onSurface }}>{title}</span>
      <span style={{ ...ts.bodyMedium, color: v.onSurfaceVariant }}>{subtitle}</span>
      {!horizontal && (
        <span style={{
          ...ts.bodyMedium, color: v.onSurfaceVariant, marginTop: sp[2],
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden'
        }}>{supportingText}</span>
      )}
    </div>
  );

  const actionRow = actions && (
    <div style={{ display: 'flex', gap: sp[2], justifyContent: 'flex-end', padding: sp[4], paddingTop: 0 }}>
      {actions}
    </div>
  );

  const body = children || (slotOnly ? (
    <div style={{
      /* The slot layout is a single media/slot region; the file gives the horizontal slot card an
         80 dp frame, which is content height here — the slot's own minimum. */
      minHeight: horizontal ? CARD_MEASURED.frame.horizontalSlotHeight : undefined,
      aspectRatio: horizontal ? undefined : String(CARD_MEASURED.mediaRatio),
      display: 'flex', flexGrow: 1
    }}>{mediaBox}</div>
  ) : horizontal ? (
    <div style={{ display: 'flex', alignItems: 'center', gap: sp[4], padding: sp[4], minWidth: 0 }}>
      {header}
      <div style={{ flexGrow: 1, minWidth: 0 }}>{textBlock}</div>
    </div>
  ) : (
    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      {header}
      <div style={{ width: '100%', aspectRatio: String(CARD_MEASURED.mediaRatio), overflow: 'hidden', flexShrink: 0 }}>
        {mediaBox}
      </div>
      <div style={{ padding: sp[4] }}>{textBlock}</div>
      {actionRow}
    </div>
  ));

  return (
    <Root
      data-m3-card={variant}
      data-m3-layout={layout}
      data-m3-content={content}
      data-m3-state={state}
      tabIndex={interactive ? 0 : undefined}
      role={interactive ? 'button' : undefined}
      onClick={interactive ? onClick : undefined}
      onPointerEnter={interactive ? () => setHovered(true) : undefined}
      onPointerLeave={interactive ? () => { setHovered(false); setPressed(false); } : undefined}
      onPointerDown={interactive ? () => setPressed(true) : undefined}
      onPointerUp={interactive ? () => setPressed(false) : undefined}
      onFocus={interactive ? (e) => { if (e.target.matches(':focus-visible')) setFocused(true); } : undefined}
      onBlur={interactive ? () => setFocused(false) : undefined}
      style={{
        /* #58 — no width, no height. The card fills its column and grows with its content. */
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden',
        borderRadius: sh.medium,
        backgroundColor: treat.container,
        backgroundImage: 'linear-gradient(' + layer + ', ' + layer + ')',
        color: v.onSurface,
        boxShadow: level ? theme.shadows[level] : 'none',
        outline: edgeColor ? sp[1] / 4 + 'px solid ' + edgeColor : 'none',
        outlineOffset: -(sp[1] / 4),
        /* #59 — dragged is the only state that moves. Lift is what makes it read as dragged when
           the shadow is flattened in HC. */
        transform: dragged ? 'scale(1.02)' : 'none',
        cursor: interactive ? 'pointer' : 'default',
        transition: effectsTransition(theme, 'box-shadow') + ', ' + spatialTransition(theme, 'transform', 'fast'),
        ...(live === 'focused' ? { outline: sp[3] / 4 + 'px solid ' + v.secondary, outlineOffset: sp[1] / 2 } : null),
        ...styleProp
      }}
      {...rest}
    >
      {body}
    </Root>
  );
}

export default M3Card;
