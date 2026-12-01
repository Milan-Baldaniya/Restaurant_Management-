'use client';

import * as React from 'react';
import { EntDialog, useWindowSizeClass, type EntDialogProps } from '@/design-system/ent';

// EntDialog forwards `fullScreen` to MUI's Dialog, but its type declaration leaves it out.
const Dialog = EntDialog as React.ComponentType<EntDialogProps & { fullScreen?: boolean }>;

/**
 * The admin's modal: a centred dialog on a tablet or laptop, and the whole screen on a phone, where a form needs the room. The
 * dialog semantics, focus trap and Escape come from EntDialog. `wide` is for a form with a preview beside it.
 */
export function CatalogDialog({ wide = false, sx, ...props }: EntDialogProps & { wide?: boolean }) {
  const compact = useWindowSizeClass() === 'compact';
  return <Dialog fullScreen={compact} sx={wide ? { maxWidth: (theme: any) => theme.spacing(220), ...sx } : sx} {...props} />;
}
