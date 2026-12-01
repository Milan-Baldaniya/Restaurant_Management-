'use client';

import React from 'react';
import { Card, CardActionArea, CardActions, CardHeader } from '@mui/material';
import { stateLayerImage } from '../internal/stateLayer';

// DESIGN.md §3.5 — MUI Card / CardActionArea. Elevated (shadow), filled (colour), outlined (border).
const V = {
  elevated: { bgcolor: 'm3.surfaceContainerLow', rest: 1, hover: 2, variant: 'elevation' },
  filled:   { bgcolor: 'm3.surfaceContainerHighest', rest: 0, hover: 1, variant: 'elevation' },
  outlined: { bgcolor: 'm3.surface', rest: 0, hover: 1, variant: 'outlined' },
};

export const EntCard = React.forwardRef(function EntCard({ variant = 'outlined', clickable = false, padded = true, dragged = false, children, sx, ...rest }, ref) {
  const v = V[variant] || V.outlined;
  const body = padded ? <div style={{ padding: 16, display: 'flex', flexDirection: 'column', minWidth: 0 }}>{children}</div> : children;
  return (
    <Card ref={ref} variant={v.variant} elevation={dragged ? 4 : v.rest}
      sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, bgcolor: v.bgcolor, borderRadius: 'var(--md-sys-shape-corner-medium)',
        borderColor: 'm3.outlineVariant', overflow: 'hidden',
        transition: theme => theme.transitions.create('box-shadow', { duration: theme.transitions.duration.short4 }),
        ...(clickable ? { '&:hover': { boxShadow: v.hover } } : null), ...sx }}
      {...rest}>
      {clickable ? (
        <CardActionArea sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch',
          // MUI's CardActionArea paints a neutral focus/hover highlight; M3 uses a content-colour overlay.
          '& .MuiCardActionArea-focusHighlight': { display: 'none' },
          '&&:hover': { backgroundImage: stateLayerImage(8) },
          '&&.Mui-focusVisible': { backgroundImage: stateLayerImage(10) },
          '&&:active': { backgroundImage: stateLayerImage(10) } }}>{body}</CardActionArea>
      ) : body}
    </Card>
  );
});

export function EntCardHeader({ title, subhead, trailing, sx, ...rest }) {
  return (
    <CardHeader title={title} subheader={subhead} action={trailing} disableTypography={false}
      // MUI 9: title/subheaderTypographyProps were removed in favour of slotProps.title / slotProps.subheader.
      slotProps={{
        title: { sx: { typography: 'titleMedium', color: 'm3.onSurface' }, className: 'md-truncate' },
        subheader: { sx: { typography: 'bodyMedium', color: 'm3.onSurfaceVariant' }, className: 'md-truncate' },
      }}
      sx={{ padding: 0, alignItems: 'flex-start', '& .MuiCardHeader-content': { minWidth: 0 }, '& .MuiCardHeader-action': { margin: 0 }, ...sx }}
      {...rest} />
  );
}

export function EntCardActions({ children, sx, ...rest }) {
  return <CardActions sx={{ justifyContent: 'flex-end', gap: 2, padding: 2, '& > :not(style) ~ :not(style)': { marginInlineStart: 0 }, ...sx }} {...rest}>{children}</CardActions>;
}
