'use client';

import React from 'react';
import { Button, IconButton, Snackbar, SnackbarContent } from '@mui/material';
import { EntIcon } from '../icon/EntIcon';

// DESIGN.md §3.20 — MUI Snackbar + SnackbarContent on inverse-surface. One action, usually Undo. Never stacked.
export function EntSnackbar({ open = true, message, action, onAction, onClose, anchorOrigin, autoHideDuration, inline = false, sx, ...rest }) {
  const actions = (
    <>
      {action ? <Button onClick={onAction} sx={{ color: 'm3.inversePrimary', typography: 'labelLarge', fontWeight: 500, minWidth: 0, paddingInline: 1.5 }}>{action}</Button> : null}
      {onClose ? <IconButton onClick={onClose} aria-label="Dismiss" sx={{ color: 'm3.inverseOnSurface', width: 24, height: 24 }}><EntIcon name="close" size={24} /></IconButton> : null}
    </>
  );
  const content = <SnackbarContent message={message} action={actions} sx={{ minHeight: 48, maxWidth: 600, paddingInline: 2, ...sx }} />;
  if (inline) return open ? content : null;
  return (
    <Snackbar open={open} onClose={onClose} role="status"
      autoHideDuration={autoHideDuration != null ? autoHideDuration : (action ? 6000 : 4000)}
      anchorOrigin={anchorOrigin || { vertical: 'bottom', horizontal: 'left' }}
      // MUI 9: ClickAwayListenerProps is gone (slotProps.clickAwayListener) and a custom onClickAway no longer REPLACES the
      // built-in dismissal — it runs first, and the built-in one is skipped only when the event is marked defaultMuiPrevented.
      slotProps={{ clickAwayListener: { onClickAway: e => { if (e) e.defaultMuiPrevented = true; } } }} {...rest}>{content}</Snackbar>
  );
}
