import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';

export interface M3DrawerSection {
  /** Section header label (Building Blocks / Section header). Omit for a headerless section. */
  header?: string;
  items: Array<{ label: string; icon?: M3IconName; showIcon?: boolean; badgeLabel?: string }>;
}

export type M3NavigationDrawerPresentation = 'inline' | 'overlay';
export type M3NavigationDrawerType = 'modal' | 'standard';
export type M3NavigationDrawerAnchor = 'left' | 'right';

/** @deprecated In M3 Expressive the drawer is superseded by the expanded navigation rail
 *  (M3NavigationRailExpanded). Shipped for kit coverage — the kit keeps the symbol. The overlay
 *  behaviour (ruling #310) exists so products still carrying a drawer get the adopted focus
 *  contract; it does not un-deprecate the component. */
export interface M3NavigationDrawerProps extends Omit<React.HTMLAttributes<HTMLElement>, 'style'> {
  sections?: M3DrawerSection[];
  /** Flat index across all sections' items; that item renders selected (aria-current="page"). */
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  ariaLabel?: string;
  /** 'inline' (default) IS the kit specimen — no wrapper, no role, no transform.
   *  'overlay' is edge-anchored, animated, and carries the focus contract when `type="modal"`. */
  presentation?: M3NavigationDrawerPresentation;
  /** Overlay only. 'modal' (compact/medium): scrim + trap + Escape + restore, `role="dialog"`
   *  `aria-modal` on the wrapper with the `<nav>` landmark preserved inside. 'standard' (expanded,
   *  docked): no scrim, no trap, edge divider facing the content. */
  type?: M3NavigationDrawerType;
  /** Overlay only, LOGICAL: 'left' = inline-start (default — navigation lives at the start edge),
   *  'right' = inline-end. RTL mirrors without a second variant. */
  anchor?: M3NavigationDrawerAnchor;
  /** Overlay only — drives the slide and the focus contract. Inline specimens ignore it. */
  open?: boolean;
  /** Modal overlay only. */
  dismissOnScrimClick?: boolean;
  restoreFocus?: boolean;
  /** 'first' (default) focuses the first stop; 'panel' focuses the drawer; a ref focuses that node. */
  initialFocus?: 'first' | 'panel' | React.RefObject<HTMLElement>;
  /** Element id or ref the host grants inertness to while a modal overlay is open. */
  inertTarget?: string | React.RefObject<HTMLElement> | HTMLElement;
  onClose?: (e?: any) => void;
  reducedMotion?: boolean;
  node?: string;
  style?: React.CSSProperties;
}

export declare const DRAWER_MEASURED: {
  width: number; radius: number; pad: number; row: number;
  header: { height: number; padInline: number; size: number; lh: number; w: number };
};
export declare const NAV_DRAWER_BEHAVIOUR: {
  presentations: M3NavigationDrawerPresentation[];
  types: M3NavigationDrawerType[];
  anchors: M3NavigationDrawerAnchor[];
  /** The SAME object as M3SideSheet's `SIDE_DRAWER_BEHAVIOUR.contract` (ruling #309) — one contract. */
  contract: Record<M3NavigationDrawerType, {
    role: string; ariaModal: boolean; scrim: boolean; trap: boolean; escape: boolean; restoreFocus: boolean;
  }>;
  focusStops: string;
  z: number;
  ruling: string;
};
export declare function verifyNavigationDrawer(): { ok: boolean; count: number; uniqueNodes: number; node: string; rows: { headers: number; items: number; dividers: number } };
export declare function verifyNavigationDrawerOverlay(): { ok: boolean; combinations: number; sharedContract: boolean; owned: boolean; ruling: string };
export declare function M3NavigationDrawer(props: M3NavigationDrawerProps): React.ReactElement;
export default M3NavigationDrawer;
