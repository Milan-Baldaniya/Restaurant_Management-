'use client';

import React from 'react';
import { Box, Tooltip, Typography } from '@mui/material';

// DESIGN.md §3.25 — MUI Tooltip. Plain on inverse-surface; rich on surface-container with a title and actions.
// MUI gives WCAG 1.4.13: hoverable, dismissible with Esc, persistent, and shown on focus as well as hover.
export function EntTooltip({ text, title, actions, rich = false, placement = 'top', children, sx, ...rest }) {
  const body = rich ? (
    <Box>
      {title ? <Typography sx={{ typography: 'titleSmall', color: 'm3.onSurface', marginBlockEnd: 0.5 }}>{title}</Typography> : null}
      <Typography sx={{ typography: 'bodyMedium', color: 'm3.onSurfaceVariant' }}>{text}</Typography>
      {actions ? <Box sx={{ display: 'flex', gap: 2, marginBlockStart: 3 }}>{actions}</Box> : null}
    </Box>
  ) : text;
  return (
    <Tooltip title={body} placement={placement} enterDelay={500} leaveDelay={150} enterTouchDelay={0}
      describeChild={!rich}
      // MUI 9: componentsProps was removed in favour of slotProps.
      slotProps={{ tooltip: { role: rich ? 'dialog' : 'tooltip', sx: rich
        ? { bgcolor: 'm3.surfaceContainer', color: 'm3.onSurfaceVariant', borderRadius: 'var(--md-sys-shape-corner-medium)', boxShadow: 2, maxWidth: 320, padding: 4, ...sx }
        : { maxWidth: 200, ...sx } } }}
      {...rest}>{children}</Tooltip>
  );
}
