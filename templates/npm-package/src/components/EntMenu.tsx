import * as React from 'react';
import Divider from '@mui/material/Divider';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { stateLayer } from '../internal/stateLayer';
import { EntIcon } from './EntIcon';

/** Built on MUI Menu / MenuList. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Menu — a temporary surface listing choices, anchored to the control that opened it (DESIGN.md §3.14).
 * Order items by frequency, group with dividers, ~8 items before grouping. Destructive items last,
 * separated by a divider and coloured error. Never form controls inside a menu.
 */
export interface EntMenuItem {
  value?: string;
  label?: string;
  icon?: string;
  /** Trailing keyboard shortcut text. */
  shortcut?: string;
  disabled?: boolean;
  destructive?: boolean;
  submenu?: boolean;
  /** Renders a 1 dp outline-variant divider with 8 dp vertical margins. */
  divider?: boolean;
}
export interface EntMenuProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  items: EntMenuItem[];
  /** Marks the selected item with secondary-container. */
  value?: string;
  onSelect?: (value: string) => void;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.14 — MUI Menu when anchored (full ARIA menu-button pattern), MenuList on a Paper when not.
export function EntMenu({ open = true, items = [], value, onSelect, anchorEl, onClose, sx, ...rest }: EntMenuProps) {

  const rows = items.map((item, i) => item.divider
    ? <Divider key={'d' + i} sx={{ marginBlock: 2 }} />
    : (
      <MenuItem key={item.value} disabled={item.disabled} selected={item.value === value}
        onClick={() => { if (onSelect) onSelect(item.value); if (onClose) onClose(); }}
        sx={{ minHeight: 48, paddingInline: 3, gap: 3, color: item.destructive ? 'error.main' : 'm3.onSurface',
          '&.Mui-selected': { bgcolor: 'secondary.container', color: 'secondary.onContainer' },
          ...stateLayer({ bgcolor: item.value === value ? 'secondary.container' : 'transparent',
            color: item.destructive ? 'error.main' : item.value === value ? 'secondary.onContainer' : 'm3.onSurface' }) }}>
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
