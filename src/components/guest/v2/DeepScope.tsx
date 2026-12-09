'use client';

import * as React from 'react';
import { useMenuTheme } from './useMenuTheme';
import { deepScopeVars } from './deep-scope';

/**
 * A region drawn on the menu's deep colour (the lower panel of the dish drawer): everything inside it, written for ordinary surfaces, reads right on deep, because
 * its colour roles are swapped for the region (deep-scope.ts). It paints nothing itself: the caller gives it the background, the padding and the pattern.
 */
export function DeepScope({ children, className, style, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  const { tones } = useMenuTheme();
  const vars = React.useMemo(() => deepScopeVars(tones) as React.CSSProperties, [tones]);
  return (
    <div className={className} style={{ ...vars, color: 'rgb(var(--md-sys-color-on-surface-rgb))', ...style }} {...rest}>
      {children}
    </div>
  );
}
