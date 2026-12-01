import * as React from 'react';

export type M3BottomSheetLayout = 'slot' | 'empty';

export interface M3BottomSheetProps extends Omit<React.HTMLAttributes<HTMLElement>, 'style'> {
  /** Modal=True sits over a consumer-owned scrim; Modal=False (standard) carries the level-3 shadow. */
  modal?: boolean;
  layout?: M3BottomSheetLayout;
  showDragHandle?: boolean;
  /** Full height in px that snap fractions refer to. */
  expandedHeight?: number;
  /** Snap points as fractions of expandedHeight, ascending. */
  snapPoints?: number[];
  initialSnap?: number;
  /** Pin the sheet at a fraction — the specimen mode; disables drag and animation. */
  heightFraction?: number;
  reducedMotion?: boolean;
  onSnap?: (index: number) => void;
  node?: string;
  ariaLabel?: string;
  style?: React.CSSProperties;
}

export declare const BOTTOM_SHEET_MEASURED: Record<string, any>;
export declare const BOTTOM_SHEET_VARIANTS: Array<{ node: string; modal: boolean }>;
export declare const BOTTOM_SHEET_CONTENT_VARIANTS: Array<{ node: string; layout: M3BottomSheetLayout }>;
export declare function verifyBottomSheet(): { ok: boolean; count: number; uniqueNodes: number; frame: string };
export declare function M3BottomSheet(props: M3BottomSheetProps): React.ReactElement;
export default M3BottomSheet;
