import * as React from 'react';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { EntIcon } from './EntIcon';

/** Built on MUI Dialog. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Dialog — a decision required before continuing (DESIGN.md §3.10). Never for information the user can't act on.
 * Focus moves in on open and returns to the trigger on close; Esc dismisses; background content is inert.
 * The §3.10.4 contract — role (dialog | alertdialog), aria-modal, aria-labelledby, aria-describedby —
 * is applied to the dialog SURFACE, with ids generated per instance so two dialogs can coexist.
 *
 * Body handling: a string or number body is rendered as supporting text (body-medium,
 * on-surface-variant) and becomes the dialog's aria-describedby target. Any element body — a form, a
 * list, a picker — is rendered as plain content instead: forcing it into a paragraph would be invalid
 * DOM, and a whole form is not an accessible description. Label the controls inside it as usual.
 */
export interface EntDialogProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  /** Optional hero icon — centres the dialog content, per the M3 icon variant. */
  icon?: string;
  title: React.ReactNode;
  /** Primary action last (end). Use text buttons. */
  actions?: React.ReactNode;
  /** Renders role="alertdialog" for destructive confirmation; the destructive action is never the default focus. */
  destructive?: boolean;
  onClose?: () => void;
  /** Extra props for the dialog surface (MUI PaperProps). The ARIA contract is set for you. */
  paperProps?: Record<string, any>;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.10 — MUI Dialog. surface-container-high, corner extra-large, elevation 3, 24 dp padding.
// MUI owns the focus trap, focus restoration, Esc handling, inert background and scroll lock.
//
// The dialog semantics go on the PAPER, never on the Modal root: MUI's root is the full-viewport
// container and holds the backdrop, so a role there produces an unnamed outer dialog wrapping a
// decorative element. Ids are generated per instance — two dialogs (or a modal date picker, which is
// also a MUI Dialog) can be mounted at once, and duplicate DOM ids break the labelling.
export function EntDialog({ open = true, icon, title, children, actions, destructive = false, fullScreen = false, onClose, paperProps, sx, ...rest }: EntDialogProps) {
  const uid = React.useId ? React.useId() : React.useMemo(() => 'd' + Math.random().toString(36).slice(2, 8), []);
  const titleId = 'ent-dialog-title-' + uid;
  const bodyId = 'ent-dialog-body-' + uid;
  // The body is rendered with component="div" so ANY content is valid DOM — the default <p> made a form
  // (the kit's Create-invoice flow) an illegal paragraph descendant. Typography stays body-medium /
  // on-surface-variant, and the node remains the aria-describedby target required by §3.10.4.
  return (
    <Dialog
      open={open} onClose={onClose} fullScreen={fullScreen} maxWidth="sm" fullWidth
      aria-labelledby={titleId} aria-describedby={bodyId}
      PaperProps={{
        // §3.10.4: role + aria-modal + aria-labelledby + aria-describedby, all on the dialog surface.
        role: destructive ? 'alertdialog' : 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': titleId,
        'aria-describedby': bodyId,
        ...paperProps,
        sx: { maxWidth: 560, textAlign: icon ? 'center' : 'start', ...sx, ...(paperProps && paperProps.sx) },
      }}
      {...rest}>
      {icon ? <Box sx={{ display: 'grid', placeItems: 'center', paddingBlockStart: 6 }}><EntIcon name={icon} size={24} color="var(--md-palette-secondary-main)" /></Box> : null}
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText component="div" id={bodyId} sx={{ typography: 'bodyMedium', color: 'm3.onSurfaceVariant' }}>{children}</DialogContentText>
      </DialogContent>
      {actions ? <DialogActions>{actions}</DialogActions> : null}
    </Dialog>
  );
}
