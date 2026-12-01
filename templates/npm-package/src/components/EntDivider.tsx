import * as React from 'react';
import Divider from '@mui/material/Divider';

/** Built on MUI Divider. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Divider — 1 dp outline-variant, used only where whitespace alone fails to communicate grouping (DESIGN.md §3.11).
 * Never between every list item. Never combined with a colour change or elevation on the same boundary.
 */
export interface EntDividerProps extends React.HTMLAttributes<HTMLHRElement> {
  orientation?: 'horizontal' | 'vertical';
  /** inset = 16 dp start inset (aligns with list text); middle = 16 dp both sides. */
  variant?: 'full-width' | 'inset' | 'middle';
  /** true when it genuinely separates groups — renders role="separator" instead of being hidden. */
  semantic?: boolean;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.11 — MUI Divider forced to outline-variant. Decorative unless "semantic" is set.
export const EntDivider = React.forwardRef<any, EntDividerProps>(function EntDivider({ orientation = 'horizontal', variant = 'full-width', semantic = false, sx, ...rest }, ref) {
  const vertical = orientation === 'vertical';
  return (
    <Divider ref={ref} orientation={orientation} flexItem={vertical}
      variant={variant === 'full-width' ? 'fullWidth' : variant}
      role={semantic ? 'separator' : 'presentation'} aria-hidden={semantic ? undefined : 'true'}
      sx={{ borderColor: 'm3.outlineVariant', ...(vertical ? { minHeight: 24, marginInline: 2 } : null), ...sx }} {...rest} />
  );
});
