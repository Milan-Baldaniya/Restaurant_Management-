'use client';

import React from 'react';
import { Badge, BottomNavigation, BottomNavigationAction, Box, Divider, Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText, ListSubheader, Typography } from '@mui/material';
import { EntIcon } from '../icon/EntIcon';
import { stateLayer } from '../internal/stateLayer';

// DESIGN.md §3.15 — rail and drawer on MUI List/ListItemButton; bar on MUI BottomNavigation.
// Items are links with aria-current="page" on the active destination — never aria-selected.
export function EntNavigationRail({ items = [], value, onChange, expanded = false, alignment = 'top', fab, sx, ...rest }) {
  return (
    <Box component="nav" aria-label="Main"
      sx={{ width: expanded ? 220 : 80, flex: '0 0 auto', display: 'flex', flexDirection: 'column',
        alignItems: expanded ? 'stretch' : 'center', gap: 3, paddingBlock: 3, paddingInline: expanded ? 3 : 0,
        justifyContent: alignment === 'middle' ? 'center' : 'flex-start',
        bgcolor: 'm3.surface', color: 'm3.onSurface',
        transition: theme => theme.transitions.create('width', { duration: theme.transitions.duration.medium4, easing: theme.transitions.easing.emphasizedDecelerate }),
        ...sx }}
      {...rest}>
      {fab ? <Box sx={{ display: 'flex', justifyContent: 'center', paddingBlockEnd: 2 }}>{fab}</Box> : null}
      {items.slice(0, 6).map(item => {
        const on = item.value === value;
        const glyph = (
          <Box sx={{ display: 'grid', placeItems: 'center', width: expanded ? 24 : 56, height: 32, borderRadius: '1000px',
            bgcolor: on && !expanded ? 'secondary.container' : 'transparent' }}>
            <EntIcon name={item.icon} size={24} fill={on ? 1 : 0} />
          </Box>
        );
        return (
          <ListItemButton key={item.value} component="a" href={item.href || '#'} aria-current={on ? 'page' : undefined}
            onClick={e => { e.preventDefault(); if (onChange) onChange(item.value); }}
            sx={{ display: 'flex', flexDirection: expanded ? 'row' : 'column', alignItems: 'center',
              justifyContent: expanded ? 'flex-start' : 'center', gap: expanded ? 3 : 0.5,
              // MUI's ListItemButton is flex:1 1 auto — inside a full-height column rail that makes
              // every destination grow to share the rail's height. Destinations are fixed at 56dp.
              flex: '0 0 auto',
              minHeight: 56, width: '100%', paddingInline: expanded ? 2 : 0,
              borderRadius: expanded ? '1000px' : 'var(--md-sys-shape-corner-medium)', textDecoration: 'none',
              bgcolor: on && expanded ? 'secondary.container' : 'transparent',
              color: on ? 'secondary.onContainer' : 'm3.onSurfaceVariant',
              ...stateLayer({ bgcolor: on && expanded ? 'secondary.container' : 'transparent',
                color: on ? 'secondary.onContainer' : 'm3.onSurfaceVariant' },
                on ? {} : { hover: { color: 'm3.onSurface' }, focus: { color: 'm3.onSurface' }, pressed: { color: 'm3.onSurface' } }) }}>
            {item.badge != null
              ? <Badge color="error" variant={item.badge === true ? 'dot' : 'standard'} badgeContent={item.badge === true ? undefined : item.badge}>{glyph}</Badge>
              : glyph}
            <Typography className="md-truncate" sx={{ typography: 'labelMedium', fontWeight: on ? 600 : 500, maxWidth: '100%', textAlign: expanded ? 'start' : 'center' }}>{item.label}</Typography>
          </ListItemButton>
        );
      })}
    </Box>
  );
}

export function EntNavigationBar({ items = [], value, onChange, sx, ...rest }) {
  return (
    <BottomNavigation component="nav" aria-label="Main" value={value} showLabels
      onChange={(e, v) => onChange && onChange(v)}
      sx={{ height: 80, bgcolor: 'm3.surfaceContainer', ...sx }} {...rest}>
      {items.slice(0, 5).map(item => {
        const on = item.value === value;
        const glyph = (
          <span style={{ display: 'grid', placeItems: 'center', width: 64, maxWidth: '100%', height: 32, borderRadius: 1000,
            background: on ? 'var(--md-palette-secondary-container)' : 'transparent',
            color: on ? 'var(--md-palette-secondary-onContainer)' : 'inherit',
            transition: 'background var(--md-sys-motion-duration-medium2) var(--md-sys-motion-easing-emphasized)' }}>
            <EntIcon name={item.icon} size={24} fill={on ? 1 : 0} />
          </span>
        );
        return (
          <BottomNavigationAction key={item.value} value={item.value} label={item.label}
            component="a" href={item.href || '#'} aria-current={on ? 'page' : undefined}
            icon={item.badge != null ? <Badge color="error" variant={item.badge === true ? 'dot' : 'standard'} badgeContent={item.badge === true ? undefined : item.badge}>{glyph}</Badge> : glyph}
            sx={{ textDecoration: 'none', color: on ? 'm3.onSurface' : 'm3.onSurfaceVariant', '&.Mui-selected': { color: 'm3.onSurface' },
              // MUI gives every destination a minimum of 80px. Five of them are 400px, which does not fit a 360px phone (a Galaxy S24): the first
              // and the last were pushed 20px off the screen. The destinations share the width instead, and a long label is cut with an ellipsis
              // rather than pushed into its neighbour.
              minWidth: 0, maxWidth: 'none', flex: '1 1 0', paddingInline: 0.5,
              '& .MuiBottomNavigationAction-label, &.Mui-selected .MuiBottomNavigationAction-label': { maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.75rem' } }} />
        );
      })}
    </BottomNavigation>
  );
}

export function EntNavigationDrawer({ sections = [], value, onChange, modal = false, onClose, brand, sx, 'aria-label': ariaLabel = 'Main', ...rest }) {
  return (
    <Drawer variant={modal ? 'temporary' : 'permanent'} open={modal ? true : undefined} onClose={onClose} anchor="left"
      // MUI 9: PaperProps was removed in favour of slotProps.paper.
      slotProps={{ paper: { component: 'nav', 'aria-label': ariaLabel } }}
      sx={{ width: 360, flex: '0 0 auto',
        '& .MuiDrawer-paper': { width: 360, maxWidth: '80vw', position: modal ? 'fixed' : 'relative',
          bgcolor: modal ? 'm3.surfaceContainerLow' : 'm3.surface', backgroundImage: 'none', border: 'none',
          boxShadow: modal ? 1 : 0, paddingBlock: 3,
          borderStartEndRadius: modal ? 'var(--md-sys-shape-corner-large)' : 0, borderEndEndRadius: modal ? 'var(--md-sys-shape-corner-large)' : 0 },
        ...sx }}
      {...rest}>
      {brand ? <Box sx={{ paddingInline: 6, paddingBlockEnd: 3, minWidth: 0 }}>{brand}</Box> : null}
      {sections.map((sec, si) => (
        <React.Fragment key={sec.headline || si}>
        {/* The divider sits between the lists, not inside one: a list may only contain list items. */}
        {si > 0 && !sec.headline ? <Divider sx={{ marginBlock: 2, marginInline: 2 }} /> : null}
        <List subheader={sec.headline ? <ListSubheader>{sec.headline}</ListSubheader> : undefined} sx={{ paddingBlock: 0 }}>
          {sec.items.map(item => {
            const on = item.value === value;
            return (
              <ListItem key={item.value} disablePadding>
              <ListItemButton component="a" href={item.href || '#'} aria-current={on ? 'page' : undefined}
                onClick={e => { e.preventDefault(); if (onChange) onChange(item.value); }}
                sx={{ height: 56, marginInline: 3, paddingInline: 2, borderRadius: '1000px', gap: 3,
                  bgcolor: on ? 'secondary.container' : 'transparent',
                  color: on ? 'secondary.onContainer' : 'm3.onSurfaceVariant',
                  ...stateLayer({ bgcolor: on ? 'secondary.container' : 'transparent',
                    color: on ? 'secondary.onContainer' : 'm3.onSurfaceVariant' },
                    on ? {} : { hover: { color: 'm3.onSurface' }, focus: { color: 'm3.onSurface' }, pressed: { color: 'm3.onSurface' } }) }}>
                <ListItemIcon sx={{ minWidth: 0, color: 'inherit' }}><EntIcon name={item.icon} size={24} fill={on ? 1 : 0} /></ListItemIcon>
                <ListItemText slotProps={{ primary: { sx: { typography: 'labelLarge' }, className: 'md-truncate' } }}>{item.label}</ListItemText>
                {item.badge != null ? <Typography className="md-tabular" sx={{ typography: 'labelLarge' }}>{item.badge}</Typography> : null}
              </ListItemButton>
              </ListItem>
            );
          })}
        </List>
        </React.Fragment>
      ))}
    </Drawer>
  );
}
