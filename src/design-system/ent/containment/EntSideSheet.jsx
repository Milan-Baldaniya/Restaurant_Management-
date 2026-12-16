'use client';

import React from 'react';
import { Box, Drawer, SwipeableDrawer, Typography } from '@mui/material';
import { EntIconButton } from '../actions/EntIconButton';

// DESIGN.md §3.18.2 — MUI Drawer. Docked = variant="permanent" (content reflows); modal = "temporary".
export function EntSideSheet({ open = true, title, modal = false, width = 360, children, onClose, sx, ...rest }) {
  const body = (
    <>
      <Box component="header" sx={{ display: 'flex', alignItems: 'center', gap: 2, padding: 6, paddingBlockEnd: 4 }}>
        <Typography component="h2" className="md-truncate" sx={{ flex: 1, minWidth: 0, typography: 'titleLarge' }}>{title}</Typography>
        <EntIconButton icon="close" label={'Close ' + (title || 'panel')} onClick={onClose} />
      </Box>
      <Box data-mobile-scroll-root="" sx={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingInline: 6, paddingBlockEnd: 6, scrollPaddingBlock: '24px max(24px, env(safe-area-inset-bottom))', WebkitOverflowScrolling: 'touch' }}>{children}</Box>
    </>
  );
  return (
    <Drawer anchor="right" open={open} onClose={onClose} variant={modal ? 'temporary' : 'permanent'}
      // MUI 9: PaperProps was removed in favour of slotProps.paper.
      slotProps={{ paper: { component: 'aside', 'aria-label': title } }}
      sx={{ width: open ? width : 0, flex: '0 0 auto',
        '& .MuiDrawer-paper': { width, position: modal ? 'fixed' : 'relative', display: 'flex', flexDirection: 'column',
          bgcolor: 'm3.surfaceContainerLow', backgroundImage: 'none',
          borderStartStartRadius: 'var(--md-sys-shape-corner-large)', borderEndStartRadius: 'var(--md-sys-shape-corner-large)',
          boxShadow: modal ? 1 : 0, border: 'none' },
        ...sx }}
      {...rest}>{body}</Drawer>
  );
}

// DESIGN.md §3.18.1 — MUI SwipeableDrawer, corner extra-large top corners, 32×4 drag handle.
export function EntBottomSheet({ open = true, modal = true, children, onClose, sx, ...rest }) {
  return (
    <SwipeableDrawer anchor="bottom" open={open} onClose={onClose} onOpen={() => {}} disableSwipeToOpen
      variant={modal ? 'temporary' : 'persistent'}
      // Full width on a phone, centred and at most 640dp wide on anything larger (the M3 bottom-sheet rule). Without an explicit width the
      // drawer's default 360px applies and the sheet floats short of the screen's edge.
      sx={{ '& .MuiDrawer-paper': { width: '100%', maxWidth: 640, marginInline: 'auto', maxHeight: 'calc(100% - 72px)', bgcolor: 'm3.surfaceContainerLow', backgroundImage: 'none',
        borderStartStartRadius: 'var(--md-sys-shape-corner-extra-large)', borderStartEndRadius: 'var(--md-sys-shape-corner-extra-large)',
        paddingInline: 4, paddingBlockEnd: 6 }, ...sx }}
      {...rest}>
      <Box sx={{ display: 'grid', placeItems: 'center', height: 48 }}>
        <Box role="button" tabIndex={0} aria-label="Resize"
          sx={{ width: 32, height: 4, borderRadius: '1000px', bgcolor: 'm3.onSurfaceVariant', opacity: 0.4 }} />
      </Box>
      <Box data-mobile-scroll-root="" sx={{ overflowY: 'auto', scrollPaddingBlock: '24px max(24px, env(safe-area-inset-bottom))', WebkitOverflowScrolling: 'touch' }}>{children}</Box>
    </SwipeableDrawer>
  );
}
