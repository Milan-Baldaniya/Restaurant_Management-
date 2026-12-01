import * as React from 'react';

export type M3ListType =
  | 'standard' | 'segmented' | 'expandable' | 'draggable'
  | 'swipable-standard' | 'swipable-segmented';

export interface M3ListRow {
  headlineText: string;
  supportingLineText?: string;
  /** `expandable` only — the disclosure region's content. */
  detailText?: string;
}

export interface M3ListProps {
  type?: M3ListType;
  /** The kit's second axis. Rows render as 3-line when true, 1-line when false. */
  multiLine?: boolean;
  rows?: M3ListRow[];
  /** Standard lists only; segmented ones separate by gap and fill instead. */
  showDividers?: boolean;
  /** The list's accessible name — required for `role="list"` to be useful. */
  label?: string;
  node?: string;
  thumbnailSrc?: string;
  style?: React.CSSProperties;
}
export declare const M3List: React.FC<M3ListProps>;
/** The 12 [node, type, multiLine] the .fig ships. */
export declare const LIST_TYPE_VARIANTS: Array<[string, M3ListType, boolean]>;
export declare const LIST_MEASURED_CONTAINER: { segmentedGap: number; segmentedRadius: number; dividerHeight: number };
export declare function verifyListTypes(rows?: unknown[]): {
  count: number; uniqueNodes: number; unique: boolean; inRange: boolean; ok: boolean;
};
export default M3List;
