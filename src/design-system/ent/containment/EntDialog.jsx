'use client';

import React from 'react';
import { Box, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material';
import { EntIcon } from '../icon/EntIcon';

// DESIGN.md §3.10 — MUI Dialog. surface-container-high, corner extra-large, elevation 3, 24 dp padding.
// MUI owns the focus trap, focus restoration, Esc handling, inert background and scroll lock.
//
// The dialog semantics go on the PAPER, never on the Modal root: MUI's root is the full-viewport
// container and holds the backdrop, so a role there produces an unnamed outer dialog wrapping a
// decorative element. Ids are generated per instance — two dialogs (or a modal date picker, which is
// also a MUI Dialog) can be mounted at once, and duplicate DOM ids break the labelling.
export function EntDialog({ open = true, icon, title, children, actions, destructive = false, fullScreen = false, onClose, paperProps, sx, ...rest }) {
  // PORT FIX: the source fell back to useMemo when React.useId was missing (React 17). That conditional hook call is a
  // rules-of-hooks error (fatal in `next build`); React 18 always has useId, so the dead fallback is removed.
  const uid = React.useId();
  const titleId = 'ent-dialog-title-' + uid;
  const bodyId = 'ent-dialog-body-' + uid;
  // The body is rendered with component="div" so ANY content is valid DOM — the default <p> made a form
  // (the kit's Create-invoice flow) an illegal paragraph descendant. Typography stays body-medium /
  // on-surface-variant, and the node remains the aria-describedby target required by §3.10.4.
  return (
    <Dialog
      open={open} onClose={onClose} fullScreen={fullScreen} maxWidth="sm" fullWidth
      aria-labelledby={titleId} aria-describedby={bodyId}
      // MUI 9: PaperProps was removed in favour of slotProps.paper (the `paperProps` prop of EntDialog keeps its name).
      slotProps={{ paper: {
        // §3.10.4: role + aria-modal + aria-labelledby + aria-describedby, all on the dialog surface.
        role: destructive ? 'alertdialog' : 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': titleId,
        'aria-describedby': bodyId,
        ...paperProps,
        // The paper must not scroll: MUI gives it `overflow-y: auto` as well as the body, so a long form had TWO scrollbars, and the buttons (inside
        // the paper) scrolled away with the outer one. Only the body scrolls; the title and the buttons stay where they are.
        // `clip`, not `hidden`: a hidden box can still be scrolled by script, and the browser does that to bring a focused field into view (it
        // pushed the title off the top when the photo box was clicked). A clipped box cannot scroll at all.
        sx: {
          maxWidth: fullScreen ? 'none' : 560,
          height: fullScreen ? '100dvh' : undefined,
          maxHeight: fullScreen ? '100dvh' : undefined,
          textAlign: icon ? 'center' : 'start',
          overflow: 'clip',
          ...sx,
          ...(paperProps && paperProps.sx),
          '& .MuiDialogContent-root': {
            scrollPaddingBlock: '24px max(24px, env(safe-area-inset-bottom))',
            WebkitOverflowScrolling: 'touch',
            ...(sx && sx['& .MuiDialogContent-root']),
            ...(paperProps && paperProps.sx && paperProps.sx['& .MuiDialogContent-root']),
          },
        },
      } }}
      {...rest}>
      {icon ? <Box sx={{ display: 'grid', placeItems: 'center', paddingBlockStart: 6 }}><EntIcon name={icon} size={24} color="var(--md-palette-secondary-main)" /></Box> : null}
      <DialogTitle id={titleId}>{title}</DialogTitle>
      {/* position: relative makes the body the anchor of everything positioned inside it (a visually hidden file input, a "screen reader only"
          label). Without it their anchor was the paper, so they stuck out below the body and made the paper itself scrollable: the cause of the
          second scrollbar, and of the title jumping off the top when the photo box was clicked. */}
      <DialogContent data-mobile-scroll-root="" sx={{ position: 'relative' }}>
        <DialogContentText component="div" id={bodyId} sx={{ typography: 'bodyMedium', color: 'm3.onSurfaceVariant' }}>{children}</DialogContentText>
      </DialogContent>
      {actions ? <DialogActions>{actions}</DialogActions> : null}
    </Dialog>
  );
}
