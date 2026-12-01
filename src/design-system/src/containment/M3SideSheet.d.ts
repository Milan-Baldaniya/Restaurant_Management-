import * as React from 'react';

export type M3SideSheetType = 'modal' | 'standard';
export type M3SideSheetLayout = 'slot' | 'empty';
export type M3SideSheetPresentation = 'inline' | 'overlay';
export type M3SideSheetAnchor = 'right' | 'left';

export interface M3SideSheetProps extends Omit<React.HTMLAttributes<HTMLElement>, 'style'> {
  /** Modal: r16 on surface-container-low. Standard: r0 on surface with a leading-edge divider. */
  type?: M3SideSheetType;
  showBack?: boolean;
  /** The kit's content building block: 'slot' renders the slot placeholder; 'empty' renders children. */
  layout?: M3SideSheetLayout;
  headline?: string;
  /** Optional second line under the title (owned extension #309) — identity context, not instructions. */
  subtitle?: string;
  /** Slot for an M3Avatar (or any node). Compose it — the drawer never draws a face itself. */
  avatar?: React.ReactNode;
  /** Slot under the header for M3Tabs / sub-nav. Compose the real component; the drawer only frames it. */
  tabs?: React.ReactNode;
  showClose?: boolean;
  showActions?: boolean;
  /** Replaces the default Save/Cancel pair inside the actions row. Compose M3Buttons. */
  actions?: React.ReactNode;
  primaryLabel?: string;
  secondaryLabel?: string;
  /** 'inline' (default) IS the kit specimen. 'overlay' is the standard drawer: edge-anchored, animated,
   *  scrim + focus contract when `type="modal"`. Ruling #309. */
  presentation?: M3SideSheetPresentation;
  /** Overlay only. Right is the default: a detail/edit panel beside retained context. */
  anchor?: M3SideSheetAnchor;
  /** Overlay only — drives the slide and the focus contract. Inline specimens ignore it. */
  open?: boolean;
  dismissOnScrimClick?: boolean;
  /** Restore focus to the invoker when a modal overlay closes. Default true. */
  restoreFocus?: boolean;
  /** 'first' focusable (default), 'panel' itself, or a ref to the element that should receive focus. */
  initialFocus?: 'first' | 'panel' | React.RefObject<HTMLElement>;
  /** Element (or its id) the host wants held inert while a modal overlay is open. Restored on close. */
  inertTarget?: string | HTMLElement | React.RefObject<HTMLElement>;
  /** Overrides the `prefers-reduced-motion` read — proof boards pin it. */
  reducedMotion?: boolean;
  onBack?: () => void;
  onClose?: (e?: any) => void;
  onPrimary?: () => void;
  onSecondary?: () => void;
  height?: number | string;
  node?: string;
  ariaLabel?: string;
  style?: React.CSSProperties;
}

export declare const SIDE_SHEET_MEASURED: Record<string, any>;
/** OWNED (#309) — the behaviour layer's own geometry; the kit's table stays pristine. */
export declare const SIDE_DRAWER_MEASURED: { z: number; headerMin: number; avatar: number; iconStop: number };
export declare const SIDE_DRAWER_BEHAVIOUR: {
  presentations: M3SideSheetPresentation[];
  anchors: M3SideSheetAnchor[];
  contract: Record<M3SideSheetType, {
    role: string; ariaModal: boolean; scrim: boolean; trap: boolean; escape: boolean; restoreFocus: boolean;
  }>;
  focusStops: string;
};
export declare const SIDE_SHEET_VARIANTS: Array<{ node: string; type: M3SideSheetType; showBack: boolean }>;
export declare const SIDE_SHEET_CONTENT_VARIANTS: Array<{ node: string; layout: M3SideSheetLayout }>;
export declare function verifySideSheet(): { ok: boolean; count: number; uniqueNodes: number; frame: string };
export declare function verifyDrawer(): { ok: boolean; count: number; combinations: number; owned: boolean; ruling: string };
export declare function M3SideSheet(props: M3SideSheetProps): React.ReactElement;
export default M3SideSheet;
