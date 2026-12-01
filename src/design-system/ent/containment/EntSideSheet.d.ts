import * as React from 'react';

/** Built on MUI Drawer / SwipeableDrawer. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Side sheet — details, properties, filters and help. Docked in expanded windows and larger (content reflows,
 * no overlay); modal in compact and medium (DESIGN.md §3.18.2). Renders as a complementary landmark.
 */
export interface EntSideSheetProps extends React.HTMLAttributes<HTMLElement> {
  open?: boolean;
  /** Header text; also the sheet's accessible name. */
  title: string;
  /** Overlays with a scrim and traps focus. */
  modal?: boolean;
  /** 256-400 dp. */
  width?: number;
  onClose?: () => void;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntSideSheet(props: EntSideSheetProps): JSX.Element;

/** Bottom sheet — compact-window contextual actions, filters and pickers. Snap points: half and full height only. */
export interface EntBottomSheetProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  modal?: boolean;
  onClose?: () => void;
}
export declare function EntBottomSheet(props: EntBottomSheetProps): JSX.Element;
