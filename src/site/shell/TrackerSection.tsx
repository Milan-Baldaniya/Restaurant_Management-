import * as React from 'react';
import type { ChapterKey } from './chapters';

// A chapter wrapper for S4: `<TrackerSection id="scan">...</TrackerSection>` is `<div id="scan" data-chapter="scan">`. The tracker's links go to
// its id (#scan) and the tracker's states follow the wrapper through a band at 40 to 45 % of the viewport, so each wrapper must be a real box in the
// flow, where its chapter's beat is scrolled to; the five together tile the scroll range of S4, in order (the fill runs from the first one's top
// to the last one's bottom minus a screen). Server-safe: no hooks, usable from a server component. See the data attributes at the top of
// SiteShell.tsx.

export interface TrackerSectionProps extends Omit<React.HTMLAttributes<HTMLElement>, 'id'> {
  id: ChapterKey;
  /** The element to render. A div unless the chapter has its own landmark. Default `div`. */
  as?: 'div' | 'section';
}

export function TrackerSection({ id, as: Tag = 'div', children, ...rest }: TrackerSectionProps) {
  return (
    <Tag {...rest} id={id} data-chapter={id}>
      {children}
    </Tag>
  );
}
