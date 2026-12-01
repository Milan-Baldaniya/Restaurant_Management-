import * as React from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import { EntIconButton } from './EntIconButton';

/** Built on MUI Box scroll-snap + IconButton controls. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Carousel — a horizontally scrolling collection where items are peeked, not paginated (DESIGN.md §3.6).
 * In enterprise UI limited to media galleries and dashboards. Never for navigation or must-not-miss content.
 * Never autoplays.
 */
export interface EntCarouselProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Required name for the carousel group. */
  label: string;
  layout?: 'multi-browse' | 'uncontained' | 'hero';
  /** Fixed per instance — content never changes carousel height. */
  height?: number;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.6 — CSS scroll-snap on a MUI Box plus IconButton controls. No third-party carousel library.
export function EntCarousel({ label, layout = 'multi-browse', height = 200, children, sx, ...rest }: EntCarouselProps) {
  const ref = React.useRef(null);
  const nudge = dir => { if (ref.current) ref.current.scrollBy({ left: dir * 240, behavior: 'smooth' }); };
  const itemWidth = layout === 'hero' ? 'calc(100% - 48px)' : layout === 'uncontained' ? '200px' : '240px';
  const count = React.Children.count(children);
  return (
    <Box role="group" aria-roledescription="carousel" aria-label={label} sx={{ position: 'relative', ...sx }} {...rest}>
      <Box ref={ref} sx={{ display: 'flex', gap: 2, overflowX: 'auto', height, scrollSnapType: 'inline mandatory', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
        {React.Children.map(children, (child, i) => (
          <Box role="group" aria-label={(i + 1) + ' of ' + count}
            sx={{ flex: '0 0 auto', width: itemWidth, height: '100%', scrollSnapAlign: 'start', borderRadius: 'var(--md-sys-shape-corner-large)', overflow: 'hidden' }}>{child}</Box>
        ))}
      </Box>
      <Box sx={{ position: 'absolute', insetBlockStart: '50%', insetInline: 4, transform: 'translateY(-50%)', display: 'flex', justifyContent: 'space-between', pointerEvents: 'none' }}>
        {[['chevron_left', 'Previous', -1], ['chevron_right', 'Next', 1]].map(([icon, lbl, dir]) => (
          <Paper key={lbl} elevation={1} sx={{ pointerEvents: 'auto', borderRadius: '1000px', bgcolor: 'm3.surfaceContainerHigh' }}>
            <EntIconButton icon={icon} label={lbl} onClick={() => nudge(dir)} />
          </Paper>
        ))}
      </Box>
    </Box>
  );
}
