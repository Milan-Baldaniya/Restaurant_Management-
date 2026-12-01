import * as React from 'react';
import { M3CarouselItemData } from './M3Carousel';

/**
 * Full-screen media viewer — a SEPARATE composition, not a carousel layout (ruling #63).
 * One item per page, no gutters, no size rhythm, plus a dismissal affordance and a page counter.
 * The .fig defines it for mobile only; there is no tablet full-screen (#144).
 */
export interface M3CarouselFullScreenProps {
  items?: M3CarouselItemData[];
  /** Current page. Controlled — pair with `onIndexChange`. */
  index?: number;
  showText?: boolean;
  itemSrc?: string;
  onDismiss?: React.MouseEventHandler<HTMLButtonElement>;
  onIndexChange?: (index: number) => void;
  label?: string;
  /** Defaults to the symbol's 892 dp page height; pass `'100vh'` for a real viewer. */
  height?: number | string;
  style?: React.CSSProperties;
}
export declare const M3CarouselFullScreen: React.FC<M3CarouselFullScreenProps>;
export default M3CarouselFullScreen;
