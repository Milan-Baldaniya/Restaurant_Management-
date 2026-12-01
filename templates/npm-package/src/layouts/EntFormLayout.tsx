import * as React from 'react';
import Box from '@mui/material/Box';

/**
 * Form page shape — a single centred column sized in rem so browser text scaling widens the measure
 * instead of clipping it. Narrow 30rem · medium 40rem · wide 52rem.
 */
export interface EntFormLayoutProps extends React.HTMLAttributes<HTMLDivElement> {
  header?: React.ReactNode;
  /** Action row, aligned to the end of the column. */
  footer?: React.ReactNode;
  width?: 'narrow' | 'medium' | 'wide';
  children?: React.ReactNode;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §1.6.3 — a single centred column for data entry. Sized in rem, never px, so a user's
// browser text size widens the measure instead of clipping the layout.
export function EntFormLayout({ header, footer, children, width = 'medium', sx, ...rest }: EntFormLayoutProps) {
  const max = { narrow: '30rem', medium: '40rem', wide: '52rem' }[width] || '40rem';
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', paddingBlock: 6, paddingInline: 4, minWidth: 0, ...sx }} {...rest}>
      <Box sx={{ width: '100%', maxWidth: max, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {header}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>{children}</Box>
        {footer ? <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>{footer}</Box> : null}
      </Box>
    </Box>
  );
}
