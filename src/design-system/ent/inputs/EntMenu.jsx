'use client';

import React from 'react';
import { Divider, ListItemIcon, ListItemText, Menu, MenuItem, MenuList, Paper, Typography } from '@mui/material';
import { stateLayer } from '../internal/stateLayer';
import { EntIcon } from '../icon/EntIcon';

// DESIGN.md §3.14 — MUI Menu when anchored (full ARIA menu-button pattern), MenuList on a Paper when not.
export function EntMenu({ open = true, items = [], value, onSelect, anchorEl, onClose, sx, ...rest }) {

  const rows = items.map((item, i) => item.divider
    ? <Divider key={'d' + i} sx={{ marginBlock: 2 }} />
    : (
      // A row with no value (an information row) is never "the selected one": undefined === undefined used to highlight it.
      // `role: 'menuitemradio'` with `checked` marks a one-of-many choice (a language) so a screen reader says which one is on.
      <MenuItem key={item.value ?? 'row' + i} disabled={item.disabled} selected={item.value !== undefined && item.value === value} role={item.role} aria-checked={item.checked}
        onClick={() => { if (onSelect) onSelect(item.value); if (onClose) onClose(); }}
        sx={{ minHeight: 48, paddingInline: 3, gap: 3, color: item.destructive ? 'error.main' : 'm3.onSurface',
          '&.Mui-selected': { bgcolor: 'secondary.container', color: 'secondary.onContainer' },
          // An information row is not an action (it is disabled so it cannot be clicked or focused), but it must stay readable.
          ...(item.info ? { '&.Mui-disabled': { opacity: 1 } } : null),
          ...stateLayer({ bgcolor: item.value !== undefined && item.value === value ? 'secondary.container' : 'transparent',
            color: item.destructive ? 'error.main' : item.value !== undefined && item.value === value ? 'secondary.onContainer' : 'm3.onSurface' }) }}>
        {item.icon ? <ListItemIcon sx={{ minWidth: 0, color: item.destructive ? 'error.main' : 'm3.onSurfaceVariant' }}><EntIcon name={item.icon} size={24} /></ListItemIcon> : null}
        <ListItemText>{item.label}</ListItemText>
        {item.shortcut ? <Typography sx={{ typography: 'labelLarge', color: 'm3.onSurfaceVariant', marginInlineStart: 3 }}>{item.shortcut}</Typography> : null}
        {item.submenu ? <EntIcon name="arrow_right" size={24} color="var(--md-palette-m3-onSurfaceVariant)" /> : null}
      </MenuItem>
    ));

  if (anchorEl !== undefined) return <Menu open={open} anchorEl={anchorEl} onClose={onClose} sx={sx} {...rest}>{rows}</Menu>;
  if (!open) return null;
  return (
    <Paper elevation={2} sx={{ minWidth: 112, maxWidth: 280, maxHeight: '60vh', overflowY: 'auto', bgcolor: 'm3.surfaceContainer', borderRadius: 'var(--md-sys-shape-corner-extra-small)', ...sx }} {...rest}>
      <MenuList sx={{ paddingBlock: 2 }}>{rows}</MenuList>
    </Paper>
  );
}
