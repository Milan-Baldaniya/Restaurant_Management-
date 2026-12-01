import * as React from 'react';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import SwipeableDrawer from '@mui/material/SwipeableDrawer';
import Typography from '@mui/material/Typography';
import { EntIconButton } from './EntIconButton';

/** Built on MUI Drawer / SwipeableDrawer. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Side sheet — details, properties, filters and help. Docked in expanded windows and larger (content reflows,
 * no overlay); modal in compact and medium (DESIGN.md §3.18.2). Renders as a complementary landmark.
 */
export interface EntSideSheetProps extends React.HTMLAttributes<HTMLElement> {
  open?: boolean;
  /** Header text; also the sheet's accessible name. */
  title: string;
  /** Overlays with a scrim and traps focus. */
  modal?: boolean;
  /** 256-400 dp. */
  width?: number;
  onClose?: () => void;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

/** Bottom sheet — compact-window contextual actions, filters and pickers. Snap points: half and full height only. */
export interface EntBottomSheetProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  modal?: boolean;
  onClose?: () => void;
}

// DESIGN.md §3.18.2 — MUI Drawer. Docked = variant="permanent" (content reflows); modal = "temporary".
export function EntSideSheet({ open = true, title, modal = false, width = 360, children, onClose, sx, ...rest }: EntSideSheetProps) {
  const body = (
    <>
      <Box component="header" sx={{ display: 'flex', alignItems: 'center', gap: 2, padding: 6, paddingBlockEnd: 4 }}>
        <Typography component="h2" className="md-truncate" sx={{ flex: 1, minWidth: 0, typography: 'titleLarge' }}>{title}</Typography>
        <EntIconButton icon="close" label={'Close ' + (title || 'panel')} onClick={onClose} />
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingInline: 6, paddingBlockEnd: 6 }}>{children}</Box>
    </>
  );
  return (
    <Drawer anchor="right" open={open} onClose={onClose} variant={modal ? 'temporary' : 'permanent'}
      PaperProps={{ component: 'aside', 'aria-label': title }}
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
export function EntBottomSheet({ open = true, modal = true, children, onClose, sx, ...rest }: EntBottomSheetProps) {
  return (
    <SwipeableDrawer anchor="bottom" open={open} onClose={onClose} onOpen={() => {}} disableSwipeToOpen
      variant={modal ? 'temporary' : 'persistent'}
      sx={{ '& .MuiDrawer-paper': { maxHeight: 'calc(100% - 72px)', bgcolor: 'm3.surfaceContainerLow', backgroundImage: 'none',
        borderStartStartRadius: 'var(--md-sys-shape-corner-extra-large)', borderStartEndRadius: 'var(--md-sys-shape-corner-extra-large)',
        paddingInline: 4, paddingBlockEnd: 6 }, ...sx }}
      {...rest}>
      <Box sx={{ display: 'grid', placeItems: 'center', height: 48 }}>
        <Box role="button" tabIndex={0} aria-label="Resize"
          sx={{ width: 32, height: 4, borderRadius: '1000px', bgcolor: 'm3.onSurfaceVariant', opacity: 0.4 }} />
      </Box>
      <Box sx={{ overflowY: 'auto' }}>{children}</Box>
    </SwipeableDrawer>
  );
}
