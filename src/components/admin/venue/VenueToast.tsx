'use client';

import * as React from 'react';
import { EntSnackbar } from '@/design-system/ent';

/**
 * One short confirmation at a time. It keeps the last message while it fades out, so the text never blanks before the
 * snackbar is gone, and sits above the phone's bottom bar. The system's snackbar root stretches across a narrow window (its
 * breakpoint is not one of ours), and its timer pauses while the pointer is over the root, so the root is held to the width of
 * the message: a toast must never sit over a control and hold on to the pointer.
 */
export function VenueToast({ message, onClose }: { message: string | null; onClose: () => void }) {
  const last = React.useRef('');
  if (message) last.current = message;
  return (
    <EntSnackbar
      open={message !== null}
      message={last.current}
      onClose={onClose}
      className="mb-20 m3-medium:mb-0"
      style={{ right: 'auto' }}
      data-testid="venue-toast"
    />
  );
}
