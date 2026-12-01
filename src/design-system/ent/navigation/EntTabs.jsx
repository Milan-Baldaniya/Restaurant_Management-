'use client';

import React from 'react';
import { Badge, Box, Tab, Tabs } from '@mui/material';
import { stateLayer } from '../internal/stateLayer';
import { EntIcon } from '../icon/EntIcon';

// DESIGN.md §3.22 — MUI Tabs / Tab. Primary: 3 dp indicator at label width. Secondary: 2 dp, full tab width.
export function EntTabs({ tabs = [], value, onChange, variant = 'primary', scrollable = false, sx, ...rest }) {
  return (
    <Tabs value={value} onChange={(e, v) => onChange && onChange(v)}
      variant={scrollable ? 'scrollable' : variant === 'secondary' ? 'fullWidth' : 'standard'}
      scrollButtons={scrollable ? 'auto' : false}
      selectionFollowsFocus={false}
      // MUI 9: TabIndicatorProps was removed in favour of slotProps.indicator.
      slotProps={{ indicator: { sx: { height: variant === 'primary' ? 3 : 2, borderRadius: '3px 3px 0 0', bgcolor: 'primary.main' } } }}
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

export function EntTabPanel({ value, children, sx, ...rest }) {
  return <Box role="tabpanel" id={'panel-' + value} aria-labelledby={'tab-' + value} tabIndex={0} sx={sx} {...rest}>{children}</Box>;
}
