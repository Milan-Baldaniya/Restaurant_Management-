import * as React from 'react';
import Box from '@mui/material/Box';
import { EntAppBar } from '../components/EntAppBar';
import { EntAdaptiveNavigation } from './EntAdaptiveNavigation';
import { useWindowSizeClass } from './EntGrid';
import type { EntNavItem } from '../components/EntNavigationRail';
import type { EntWindowSizeClass } from './EntGrid';


/**
 * The application scaffold (DESIGN.md §1.6.2). Orchestrates the top app bar, the adaptive navigation
 * surface, a FAB slot, a snackbar host and the single scrolling content canvas.
 *
 * The scaffold owns the ONLY scroll container in the app — that is what makes the app bar's scroll
 * state reliable, and what stops nested scrollbars appearing on dense screens.
 */
export interface EntScaffoldProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'title'> {
  /** Page title — becomes the page h1. Omit to render no app bar. */
  title?: React.ReactNode;
  leading?: React.ReactNode;
  actions?: React.ReactNode;
  appBarSize?: 'small' | 'medium' | 'large';
  /** Center-aligned top app bar profile. Compact windows only, per M3. */
  centeredAppBar?: boolean;
  items?: EntNavItem[];
  sections?: Array<{ headline?: string; items: EntNavItem[] }>;
  value?: string;
  onChange?: (value: string) => void;
  drawerFrom?: EntWindowSizeClass;
  brand?: React.ReactNode;
  /** FAB slot — floats above the content canvas, clearing the bottom bar on compact. */
  fab?: React.ReactNode;
  /** Snackbar host. Render an EntSnackbar here so alerts sit above every surface. */
  snackbar?: React.ReactNode;
  children?: React.ReactNode;
  sx?: any;
}

// DESIGN.md §1.6.2 — the master scaffold. Owns the app bar, the adaptive navigation surface, the FAB
// slot, the snackbar host and the one scrolling region. Nothing else in the app should scroll.
export function EntScaffold({
  title, leading, actions, appBarSize = 'small', centeredAppBar = false,
  items = [], sections, value, onChange, drawerFrom = 'large', brand,
  fab, snackbar, children, sx, ...rest
}: EntScaffoldProps) {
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
