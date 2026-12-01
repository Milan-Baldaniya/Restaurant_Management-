import * as React from 'react';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Snackbar from '@mui/material/Snackbar';
import SnackbarContent from '@mui/material/SnackbarContent';
import { EntIcon } from './EntIcon';

/** Built on MUI Snackbar + SnackbarContent. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Snackbar — brief confirmation of a completed action, at most one action, usually Undo (DESIGN.md §3.20).
 * Name the object: "Invoice 4821 archived", never "Success!". Never for errors that need action.
 * Never stacked — queue one at a time. 4 s without an action, 6-10 s with one; the timer pauses on hover and focus.
 */
export interface EntSnackbarProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  message: React.ReactNode;
  /** Single action label — usually "Undo". Its accessible name should include the context. */
  action?: string;
  onAction?: () => void;
  /** Optional close affordance, single-line snackbars only. */
  onClose?: () => void;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.20 — MUI Snackbar + SnackbarContent on inverse-surface. One action, usually Undo. Never stacked.
export function EntSnackbar({ open = true, message, action, onAction, onClose, anchorOrigin, autoHideDuration, inline = false, sx, ...rest }: EntSnackbarProps) {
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
      ClickAwayListenerProps={{ onClickAway: () => {} }} {...rest}>{content}</Snackbar>
  );
}
