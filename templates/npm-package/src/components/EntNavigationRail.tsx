import * as React from 'react';
import Badge from '@mui/material/Badge';
import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import Typography from '@mui/material/Typography';
import { EntIcon } from './EntIcon';
import { stateLayer } from '../internal/stateLayer';

/** Built on MUI List / ListItemButton / BottomNavigation / Drawer. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

export interface EntNavItem {
  value: string;
  label: string;
  /** Material Symbols glyph; renders FILL 1 when active. */
  icon: string;
  href?: string;
  /** true = dot badge, number = count. Fold the count into the item's accessible name. */
  badge?: boolean | number | string;
}

/**
 * Navigation rail — the default navigation for medium and expanded windows (DESIGN.md §3.15.3).
 * 3-6 destinations, never actions. Active state = indicator + FILL 1 + label weight.

 */
export interface EntNavigationRailProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  items: EntNavItem[];
  value?: string;
  onChange?: (value: string) => void;
  /** 220 dp expanded form. */
  expanded?: boolean;
  /** top is the enterprise default. */
  alignment?: 'top' | 'middle';
  /** Optional 56 dp FAB slot at the top of the rail. */
  fab?: React.ReactNode;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

/** Navigation bar — compact windows only, 3-5 destinations, labels always visible (DESIGN.md §3.15.1). */
export interface EntNavigationBarProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  items: EntNavItem[];
  value?: string;
  onChange?: (value: string) => void;
}

/** Navigation drawer — 360 dp. Standard (docked) at large/extra-large; modal when invoked from a rail or app bar. */
export interface EntNavigationDrawerProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  sections: Array<{ headline?: string; items: EntNavItem[] }>;
  value?: string;
  onChange?: (value: string) => void;
  modal?: boolean;
  onClose?: () => void;
  /** Branding slot above the first group — a wordmark or product name, never a second navigation row. */
  brand?: React.ReactNode;
}

// DESIGN.md §3.15 — rail and drawer on MUI List/ListItemButton; bar on MUI BottomNavigation.
// Items are links with aria-current="page" on the active destination — never aria-selected.
export function EntNavigationRail({ items = [], value, onChange, expanded = false, alignment = 'top', fab, sx, ...rest }: EntNavigationRailProps) {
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

export function EntNavigationBar({ items = [], value, onChange, sx, ...rest }: EntNavigationBarProps) {
  return (
    <BottomNavigation component="nav" aria-label="Main" value={value} showLabels
      onChange={(e, v) => onChange && onChange(v)}
      sx={{ height: 80, bgcolor: 'm3.surfaceContainer', ...sx }} {...rest}>
      {items.slice(0, 5).map(item => {
        const on = item.value === value;
        const glyph = (
          <span style={{ display: 'grid', placeItems: 'center', width: 64, height: 32, borderRadius: 1000,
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
            sx={{ textDecoration: 'none', color: on ? 'm3.onSurface' : 'm3.onSurfaceVariant', '&.Mui-selected': { color: 'm3.onSurface' } }} />
        );
      })}
    </BottomNavigation>
  );
}

export function EntNavigationDrawer({ sections = [], value, onChange, modal = false, onClose, brand, sx, ...rest }: EntNavigationDrawerProps) {
  return (
    <Drawer variant={modal ? 'temporary' : 'permanent'} open={modal ? true : undefined} onClose={onClose} anchor="left"
      PaperProps={{ component: 'nav', 'aria-label': 'Main' }}
      sx={{ width: 360, flex: '0 0 auto',
        '& .MuiDrawer-paper': { width: 360, maxWidth: '80vw', position: modal ? 'fixed' : 'relative',
          bgcolor: modal ? 'm3.surfaceContainerLow' : 'm3.surface', backgroundImage: 'none', border: 'none',
          boxShadow: modal ? 1 : 0, paddingBlock: 3,
          borderStartEndRadius: modal ? 'var(--md-sys-shape-corner-large)' : 0, borderEndEndRadius: modal ? 'var(--md-sys-shape-corner-large)' : 0 },
        ...sx }}
      {...rest}>
      {brand ? <Box sx={{ paddingInline: 6, paddingBlockEnd: 3, minWidth: 0 }}>{brand}</Box> : null}
      {sections.map((sec, si) => (
        <List key={sec.headline || si} subheader={sec.headline ? <ListSubheader>{sec.headline}</ListSubheader> : undefined} sx={{ paddingBlock: 0 }}>
          {si > 0 && !sec.headline ? <Divider sx={{ marginBlock: 2, marginInline: 2 }} /> : null}
          {sec.items.map(item => {
            const on = item.value === value;
            return (
              <ListItemButton key={item.value} component="a" href={item.href || '#'} aria-current={on ? 'page' : undefined}
                onClick={e => { e.preventDefault(); if (onChange) onChange(item.value); }}
                sx={{ height: 56, marginInline: 3, paddingInline: 2, borderRadius: '1000px', gap: 3,
                  bgcolor: on ? 'secondary.container' : 'transparent',
                  color: on ? 'secondary.onContainer' : 'm3.onSurfaceVariant',
                  ...stateLayer({ bgcolor: on ? 'secondary.container' : 'transparent',
                    color: on ? 'secondary.onContainer' : 'm3.onSurfaceVariant' },
                    on ? {} : { hover: { color: 'm3.onSurface' }, focus: { color: 'm3.onSurface' }, pressed: { color: 'm3.onSurface' } }) }}>
                <ListItemIcon sx={{ minWidth: 0, color: 'inherit' }}><EntIcon name={item.icon} size={24} fill={on ? 1 : 0} /></ListItemIcon>
                <ListItemText primaryTypographyProps={{ sx: { typography: 'labelLarge' }, className: 'md-truncate' }}>{item.label}</ListItemText>
                {item.badge != null ? <Typography className="md-tabular" sx={{ typography: 'labelLarge' }}>{item.badge}</Typography> : null}
              </ListItemButton>
            );
          })}
        </List>
      ))}
    </Drawer>
  );
}
