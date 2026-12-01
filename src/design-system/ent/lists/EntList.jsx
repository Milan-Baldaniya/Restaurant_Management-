'use client';

import React from 'react';
import { Avatar, Box, List, ListItem, ListItemAvatar, ListItemButton, ListItemIcon, ListItemText, ListSubheader, Typography } from '@mui/material';
import { stateLayer } from '../internal/stateLayer';
import { EntIcon } from '../icon/EntIcon';

// DESIGN.md §3.12 — MUI List / ListItem / ListItemButton. 56 / 72 / 88 dp by line count; density 0 / -2 / -4.
export function EntList({ density = 0, children, sx, ...rest }) {
  return <List data-density={density} sx={{ paddingBlock: 0, bgcolor: 'm3.surface', ...sx }} {...rest}>{children}</List>;
}

export function EntListSubheader({ children, sx, ...rest }) {
  return <ListSubheader sx={{ paddingInline: 4, ...sx }} {...rest}>{children}</ListSubheader>;
}

export function EntListItem({
  headline, supportingText, trailingText, leadingIcon, leadingAvatar, leadingImage, leading, trailing,
  lines = 1, selected = false, disabled = false, density = 0, onClick, sx, ...rest
}) {
  const height = (lines >= 3 ? 88 : lines === 2 ? 72 : 56) + density * 4;
  const top = lines >= 3;

  const inner = (
    <>
      {leading ? <Box sx={{ marginInlineEnd: 4, flex: '0 0 auto' }}>{leading}</Box> : null}
      {leadingIcon ? <ListItemIcon sx={{ minWidth: 0, marginInlineEnd: 4, color: selected ? 'inherit' : 'm3.onSurfaceVariant' }}><EntIcon name={leadingIcon} size={24} /></ListItemIcon> : null}
      {leadingAvatar ? <ListItemAvatar sx={{ minWidth: 0, marginInlineEnd: 4 }}><Avatar sx={{ width: 40, height: 40, bgcolor: 'primary.container', color: 'primary.onContainer', typography: 'titleMedium' }}>{leadingAvatar}</Avatar></ListItemAvatar> : null}
      {leadingImage ? <Box component="img" src={leadingImage.src} alt={leadingImage.alt || ''} sx={{ width: 56, height: 56, flex: '0 0 auto', marginInlineEnd: 4, objectFit: 'cover', borderRadius: 'var(--md-sys-shape-corner-extra-small)' }} /> : null}
      <ListItemText
        primary={headline} secondary={supportingText}
        // MUI 9: primary/secondaryTypographyProps were removed in favour of slotProps.primary / slotProps.secondary.
        slotProps={{
          primary: { sx: { typography: 'bodyLarge' }, className: 'md-truncate' },
          secondary: { sx: { typography: 'bodyMedium', color: selected ? 'inherit' : 'm3.onSurfaceVariant' }, className: top ? 'md-clamp-2' : 'md-truncate' },
        }}
        sx={{ margin: 0, minWidth: 0 }} />
      {trailingText ? <Typography className="md-tabular" sx={{ flex: '0 0 auto', marginInlineStart: 4, typography: 'labelSmall', color: selected ? 'inherit' : 'm3.onSurfaceVariant' }}>{trailingText}</Typography> : null}
      {trailing ? <Box sx={{ flex: '0 0 auto', marginInlineStart: 2 }}>{trailing}</Box> : null}
    </>
  );

  const rowSx = {
    minHeight: height, paddingInline: 4, paddingBlock: lines >= 3 ? 1.5 : 1,
    alignItems: top ? 'flex-start' : 'center',
    bgcolor: selected ? 'secondary.container' : 'transparent',
    color: selected ? 'secondary.onContainer' : 'm3.onSurface',
    ...stateLayer({ bgcolor: selected ? 'secondary.container' : 'transparent',
      color: selected ? 'secondary.onContainer' : 'm3.onSurface' }),
    ...sx,
  };

  return (
    <ListItem disablePadding sx={{ display: 'block' }} {...rest}>
      {onClick
        ? <ListItemButton onClick={onClick} disabled={disabled} selected={selected} sx={rowSx}>{inner}</ListItemButton>
        : <Box sx={{ display: 'flex', ...rowSx }}>{inner}</Box>}
    </ListItem>
  );
}
