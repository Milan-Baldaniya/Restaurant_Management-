import * as React from 'react';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { stateLayer } from '../internal/stateLayer';
import { EntIcon } from './EntIcon';

/** Built on MUI Tabs / Tab. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Tabs — peer content within one screen. Primary tabs sit directly under the app bar; secondary tabs nest
 * inside content (DESIGN.md §3.22). 2-6 tabs, 1-2 word noun labels, stable order, never for sequential steps.
 */
export interface EntTab { value: string; label: string; icon?: string; badge?: number | string }
export interface EntTabsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  tabs: EntTab[];
  value?: string;
  onChange?: (value: string) => void;
  variant?: 'primary' | 'secondary';
  /** Scroll instead of wrapping when the set exceeds the width — tab labels never truncate. */
  scrollable?: boolean;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

/** The matching panel — wires aria-labelledby and tabindex for you. */
export interface EntTabPanelProps extends React.HTMLAttributes<HTMLDivElement> { value: string }

// DESIGN.md §3.22 — MUI Tabs / Tab. Primary: 3 dp indicator at label width. Secondary: 2 dp, full tab width.
export function EntTabs({ tabs = [], value, onChange, variant = 'primary', scrollable = false, sx, ...rest }: EntTabsProps) {
  return (
    <Tabs value={value} onChange={(e, v) => onChange && onChange(v)}
      variant={scrollable ? 'scrollable' : variant === 'secondary' ? 'fullWidth' : 'standard'}
      scrollButtons={scrollable ? 'auto' : false}
      selectionFollowsFocus={false}
      TabIndicatorProps={{ sx: { height: variant === 'primary' ? 3 : 2, borderRadius: '3px 3px 0 0', bgcolor: 'primary.main' } }}
      sx={{ borderBottom: '1px solid', borderColor: 'm3.outlineVariant', bgcolor: 'm3.surface', minHeight: 48,
        '& .MuiTabs-indicator': variant === 'secondary' ? { width: '100% !important' } : null, ...sx }}
      {...rest}>
      {tabs.map(tab => (
        <Tab key={tab.value} value={tab.value} disableRipple={false}
          icon={tab.icon ? <EntIcon name={tab.icon} size={24} fill={tab.value === value ? 1 : 0} /> : undefined}
          iconPosition={variant === 'primary' ? 'top' : 'start'}
          label={tab.badge != null
            ? <Badge color="error" badgeContent={tab.badge} sx={{ '& .MuiBadge-badge': { position: 'static', transform: 'none', marginInlineStart: 1 } }}>{tab.label}</Badge>
            : tab.label}
          sx={{ minHeight: tab.icon && variant === 'primary' ? 64 : 48, minWidth: 90, paddingInline: 2, gap: variant === 'primary' ? 0.25 : 1,
            color: 'm3.onSurfaceVariant', '&.Mui-selected': { color: 'm3.onSurface' },
            ...stateLayer({ backgroundColor: 'transparent' },
              { hover: { color: 'm3.onSurface' }, focus: { color: 'm3.onSurface' }, pressed: { color: 'm3.onSurface' } }) }} />
      ))}
    </Tabs>
  );
}

export function EntTabPanel({ value, children, sx, ...rest }: EntTabPanelProps) {
  return <Box role="tabpanel" id={'panel-' + value} aria-labelledby={'tab-' + value} tabIndex={0} sx={sx} {...rest}>{children}</Box>;
}
