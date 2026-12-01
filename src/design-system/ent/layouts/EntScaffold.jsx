'use client';

import React from 'react';
import { Box } from '@mui/material';
import { EntAppBar } from '../navigation/EntAppBar';
import { EntAdaptiveNavigation } from './EntAdaptiveNavigation';
import { useWindowSizeClass } from './EntGrid';

// DESIGN.md §1.6.2 — the master scaffold. Owns the app bar, the adaptive navigation surface, the FAB
// slot, the snackbar host and the one scrolling region. Nothing else in the app should scroll.
export function EntScaffold({
  title, leading, actions, appBarSize = 'small', centeredAppBar = false,
  items = [], sections, value, onChange, drawerFrom = 'large', brand,
  fab, snackbar, children, sx, ...rest
}) {
  const cls = useWindowSizeClass();
  const compact = cls === 'compact';
  const [scrolled, setScrolled] = React.useState(false);
  const onScroll = React.useCallback(e => {
    const next = e.currentTarget.scrollTop > 0;
    setScrolled(prev => (prev === next ? prev : next));
  }, []);

  const nav = (
    <EntAdaptiveNavigation items={items} sections={sections} value={value} onChange={onChange}
      drawerFrom={drawerFrom} brand={brand} />
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0,
      bgcolor: 'm3.surface', color: 'm3.onSurface', position: 'relative', ...sx }} {...rest}>
      {title != null ? (
        <EntAppBar size={appBarSize} centered={centeredAppBar} title={title} leading={leading}
          actions={actions} scrolled={scrolled} />
      ) : null}

      <Box sx={{ display: 'flex', flex: 1, minHeight: 0, minWidth: 0 }}>
        {compact ? null : nav}
        <Box component="main" onScroll={onScroll}
          sx={{ flex: 1, minWidth: 0, overflowY: 'auto', overflowX: 'hidden',
            bgcolor: 'm3.surfaceContainerLowest' }}>
          {children}
        </Box>
      </Box>

      {compact ? nav : null}

      {fab ? (
        <Box sx={{ position: 'absolute', insetBlockEnd: compact ? 96 : 24, insetInlineEnd: 24, zIndex: 6 }}>{fab}</Box>
      ) : null}
      {snackbar}
    </Box>
  );
}
