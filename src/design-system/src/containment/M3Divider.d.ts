import * as React from 'react';

export type M3DividerOrientation = 'horizontal' | 'vertical';
export type M3DividerInset = 'full' | 'inset' | 'middle-inset' | 'subhead';

export interface M3DividerProps {
  orientation?: M3DividerOrientation;
  /** `inset` trims ONE end (line 304 / 104), `middle-inset` both (288 / 88) — measured from the drawn
   *  line, not the container padding, which disagrees (#213). `subhead` is horizontal only. */
  inset?: M3DividerInset;
  subhead?: string;
  /** `true` renders `role="presentation"`: decoration inside a component that already conveys the
   *  grouping. The default is a real `role="separator"` with `aria-orientation`. The subhead variant
   *  is never decorative — it carries a label. */
  decorative?: boolean;
  /** Override the drawn length when the divider spans a container rather than the kit's frame. */
  length?: number | string;
  style?: React.CSSProperties;
}
export declare const M3Divider: React.FC<M3DividerProps>;
/** The 7 [orientation, inset] pairs the .fig ships. */
export declare const DIVIDER_VARIANTS: Array<[M3DividerOrientation, M3DividerInset]>;
export declare const DIVIDER_MEASURED: Record<string, any>;
export default M3Divider;
