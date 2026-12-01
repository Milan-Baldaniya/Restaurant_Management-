import * as React from 'react';
import { useM3Theme } from '../../foundations/useM3Theme.js';

/* M3AppBarContent — the app bar's content building blocks, composable independently of the bar.
   Kit sets: .Building Blocks/App bar/Content/{Text Small, Text Medium, Text Large, Avatar, Thumbnail}
   Axes measured in the file: size = sm | md | lg (× alignment = centered | left) plus the two
   non-text blocks — avatar (32 dp circle) and thumbnail (278 × 40).

   Type roles: sm → titleLarge, md → headlineSmall, lg → headlineMedium (the M3 app bar ladder);
   the second line is labelMedium. All three come from the theme's typescale, never a font literal.
   Truncation: the title ellipsises at the end and carries the full string in `title` so hover
   reveals it (app-bars.md, Content slots). Pass `focusableTitle` to add the focus reveal. */
export function M3AppBarContent({
  size = 'sm',
  alignment = 'centered',
  headline = 'Label',
  showSupportingText = false,
  supportingText = 'Supporting text',
  monogram = 'A',
  avatarSrc,
  thumbnailSrc = './assets/appbar-thumbnail-placeholder.png',
  focusableTitle = false,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing;
  const ts = theme.typography;
  const centered = alignment === 'centered';

  if (size === 'avatar') {
    return (
      <div
        style={{
          width: sp[8],
          height: sp[8],
          flexShrink: 0,
          borderRadius: theme.m3.shape.full,
          overflow: 'hidden',
          display: 'grid',
          placeItems: 'center',
          backgroundColor: theme.vars.palette.m3.primaryContainer,
          color: theme.vars.palette.m3.onPrimaryContainer,
          ...style
        }}
        {...rest}
      >
        {avatarSrc
          ? <img src={avatarSrc} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          : <span style={{ ...ts.labelLarge, userSelect: 'none' }}>{monogram}</span>}
      </div>
    );
  }

  if (size === 'thumbnail') {
    return (
      <div
        style={{
          width: APPBAR_MEASURED.thumbnailWidth,
          height: sp[10],
          flexShrink: 0,
          overflow: 'hidden',
          borderRadius: theme.m3.shape.extraSmall,
          /* The kit bakes a light-mode neutral behind this bitmap (BAKED-COLOUR-SWEEP.md); the
             token equivalent is surface-container-high, so the block re-themes with the scheme. */
          backgroundColor: theme.vars.palette.m3.surfaceContainerHigh,
          ...style
        }}
        {...rest}
      >
        <img src={thumbnailSrc} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
      </div>
    );
  }

  const headlineStyle = size === 'lg' ? ts.headlineMedium : size === 'md' ? ts.headlineSmall : ts.titleLarge;

  return (
    <div
      style={{
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 0,
        alignItems: centered ? 'center' : 'flex-start',
        textAlign: centered ? 'center' : 'start',
        ...style
      }}
      {...rest}
    >
      <span
        title={headline}
        tabIndex={focusableTitle ? 0 : undefined}
        style={{
          ...headlineStyle,
          color: theme.vars.palette.m3.onSurface,
          maxWidth: '100%',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }}
      >
        {headline}
      </span>
      {showSupportingText && (
        <span
          title={supportingText}
          style={{
            ...ts.labelMedium,
            color: theme.vars.palette.m3.onSurfaceVariant,
            maxWidth: '100%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          {supportingText}
        </span>
      )}
    </div>
  );
}

/* The one dimension in this component with no token behind it: the thumbnail block's width,
   measured in the kit at 278 dp (app-bars.md, Content slots). Recorded here rather than inline so
   the literal sweep has a single place to look. */
export const APPBAR_MEASURED = { thumbnailWidth: 278 };

export default M3AppBarContent;
