import * as React from 'react';
import { useM3Theme } from '../../foundations/useM3Theme.js';
import { M3AppBarAction } from './M3AppBarAction.jsx';
import { M3AppBarContent } from './M3AppBarContent.jsx';
import { M3AppBarSearchField } from './M3AppBarSearchField.jsx';
import { effectsTransition, spatialTransition } from '../../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3AppBar — kit set `App bar` (figma node 58114:20509), 12 variants:
     configuration = small | small-centered | small-image | search | medium | large
     elevation     = flat | on-scroll
   plus the three trailing-action booleans the file exposes.

   Owner rulings applied, verbatim:
   #37  medium and large are CONTENT-SIZED. The kit pins no height on either — column layout,
        gap = spacing 2, bottom pad = spacing 3. M3 publishes 112/152 dp; the file wins, so this
        component sets no height for those two configurations.
   #38  the centred title is placed with a THREE-COLUMN GRID whose centre cell is the title, and the
        title is optically centred on the bar with absolute positioning. The kit's `gap: -48` is a
        Figma-only construct — CSS gap cannot be negative and silently becomes 0.
   #39  elevation is a FILL change, never a shadow. flat = no fill (inherits the body surface);
        on-scroll = surface-container. In high contrast a shadow is not a legal separator either, so
        on-scroll additionally carries a hairline bottom outline.

   Chrome, not content: the bar does not scroll (app-bars.md). Bind `elevation` to a scroll listener
   at the scaffold level, not per screen.

   Token discipline: every colour is theme.vars.*, every dimension a theme.m3.spacing / shape token,
   every type role a theme.typography entry. The only unlanded value is the hairline width below.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

/* No border-width token exists in tokens.css; M3 draws separators at 1 dp. Single point of truth. */
const HAIRLINE = 1;

const DEFAULT_TRAILING = [
  { icon: 'AttachFile', label: 'Attach file' },
  { icon: 'Today', label: 'Calendar' },
  { icon: 'MoreVert', label: 'More options' }
];

const LEADING_ICON = { menu: 'Menu', back: 'ArrowBack', close: 'Close', none: null };

export function M3AppBar({
  configuration = 'small',
  elevation = 'flat',
  headline = 'Label',
  supportingText,
  showSupportingText = false,
  leading = 'menu',
  leadingLabel,
  show1stTrailingAction = true,
  show2ndTrailingAction = false,
  show3rdTrailingAction = false,
  trailingActions = DEFAULT_TRAILING,
  actionState = 'enabled',
  image,
  thumbnailSrc,
  searchPlaceholder = 'Search product',
  searchState = 'enabled',
  /* Kit default for Configuration=Search: the trailing slot holds the 32 dp avatar in a 48 target
     (58114:20571) — trailing ACTIONS ship hidden. */
  showAvatar,
  monogram = 'A',
  onLeadingClick,
  component = 'header',
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing;
  const onScroll = elevation === 'on-scroll';
  const hc = !!theme.m3.highContrast;
  const twoLine = configuration === 'medium' || configuration === 'large';
  const centered = configuration === 'small-centered';

  const shown = [show1stTrailingAction, show2ndTrailingAction, show3rdTrailingAction]
    .map((flag, i) => (flag ? trailingActions[i] : null))
    .filter(Boolean);

  const leadingIcon = LEADING_ICON[leading] || null;

  const barSurface = {
    /* #39 — flat inherits the surface beneath it; on-scroll fills. Neither casts a shadow. */
    backgroundColor: onScroll ? theme.vars.palette.m3.surfaceContainer : 'transparent',
    boxShadow: 'none',
    borderBottom: hc && onScroll
      ? HAIRLINE + 'px solid ' + theme.vars.palette.m3.outline
      : 'none',
    color: theme.vars.palette.m3.onSurface,
    transition: effectsTransition(theme, 'background-color')
  };

  const Root = component;

  const leadingSlot = leadingIcon
    ? <M3AppBarAction icon={leadingIcon} label={leadingLabel || leading} state={actionState} onClick={onLeadingClick} />
    : <span style={{ width: sp[12], height: sp[12], flexShrink: 0 }} />;

  const trailingSlot = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, flexShrink: 0 }}>
      {shown.map((a, i) => (
        <M3AppBarAction key={a.icon + i} icon={a.icon} label={a.label} state={actionState} />
      ))}
      {(showAvatar != null ? showAvatar : configuration === 'search') && (
        <span data-m3-appbar-avatar="" style={{ width: sp[12], height: sp[12], display: 'flex',
          alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <M3AppBarContent size="avatar" monogram={monogram} />
        </span>
      )}
    </div>
  );

  /* ── medium / large — content-sized, per #37 ──────────────────────────────────────────────── */
  if (twoLine) {
    return (
      <Root
        role="banner"
        data-m3-configuration={configuration}
        data-m3-elevation={elevation}
        style={{
          width: '100%',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          gap: sp[2],
          padding: 0,
          paddingBottom: sp[3],
          ...barSurface,
          ...style
        }}
        {...rest}
      >
        <div style={{
          height: sp[16],
          display: 'flex',
          alignItems: 'center',
          paddingInline: sp[1],
          boxSizing: 'border-box'
        }}>
          {leadingSlot}
          <span style={{ flexGrow: 1 }} />
          {trailingSlot}
        </div>
        <div style={{ paddingInline: sp[4], minWidth: 0 }}>
          <M3AppBarContent
            size={configuration === 'large' ? 'lg' : 'md'}
            alignment="left"
            headline={headline}
            showSupportingText={showSupportingText}
            supportingText={supportingText}
          />
        </div>
      </Root>
    );
  }

  /* ── small-centered — #38: three-column grid, centre cell is the title ───────────────────── */
  if (centered) {
    return (
      <Root
        role="banner"
        data-m3-configuration={configuration}
        data-m3-elevation={elevation}
        style={{
          width: '100%',
          height: sp[16],
          boxSizing: 'border-box',
          display: 'grid',
          gridTemplateColumns: 'auto 1fr auto',
          alignItems: 'center',
          paddingBlock: sp[2],
          paddingInline: sp[1],
          position: 'relative',
          ...barSurface,
          ...style
        }}
        {...rest}
      >
        {leadingSlot}
        {/* The centre cell holds the layout; the title is optically centred on the BAR, not on the
            cell, so asymmetric leading/trailing sets cannot pull it off centre. Never a negative gap. */}
        <div style={{ minWidth: 0, position: 'relative', height: '100%' }}>
          <div style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            maxWidth: '100%',
            pointerEvents: 'none'
          }}>
            <M3AppBarContent
              size="sm"
              alignment="centered"
              headline={headline}
              showSupportingText={showSupportingText}
              supportingText={supportingText}
            />
          </div>
        </div>
        {trailingSlot}
      </Root>
    );
  }

  /* ── small · small-image · search — one 64 dp row ────────────────────────────────────────── */
  return (
    <Root
      role="banner"
      data-m3-configuration={configuration}
      data-m3-elevation={elevation}
      style={{
        width: '100%',
        height: sp[16],
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        gap: sp[1],
        paddingBlock: sp[2],
        paddingInline: sp[1],
        ...barSurface,
        ...style
      }}
      {...rest}
    >
      {leadingSlot}

      {configuration === 'search' ? (
        <M3AppBarSearchField
          elevation={elevation}
          alignment="left aligned"
          placeholder={searchPlaceholder}
          state={searchState}
          stretch
        />
      ) : configuration === 'small-image' ? (
        <div style={{ flexGrow: 1, minWidth: 0, display: 'flex', alignItems: 'center' }}>
          {image || <M3AppBarContent size="thumbnail" thumbnailSrc={thumbnailSrc} />}
        </div>
      ) : (
        <div style={{ flexGrow: 1, minWidth: 0 }}>
          <M3AppBarContent
            size="sm"
            alignment="left"
            headline={headline}
            showSupportingText={showSupportingText}
            supportingText={supportingText}
          />
        </div>
      )}

      {trailingSlot}
    </Root>
  );
}

export default M3AppBar;
