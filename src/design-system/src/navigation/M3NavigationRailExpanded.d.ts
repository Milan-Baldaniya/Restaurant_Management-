import * as React from 'react';

/** M3NavigationRailExpanded — `Navigation rail expanded`.
 *  16 symbols, 58016:36671…36854 — Type(Docked/Floating) × Alignment(Top/Middle) × Nav items(3…6).
 *  220 wide (min 220 / max 360), gap 40, padding 44/20/20/20; header = standard icon button (menu)
 *  + small extended FAB; floating adds r16 + `surface-container` fill, docked has neither.
 *  Renders a <nav> landmark named by `ariaLabel`; selection lives on the composed
 *  M3RailItemHorizontal items (exactly one aria-current). */

export interface M3RailExpandedItem {
  label: string;
  icon?: string;
  badge?: 'none' | 'small' | 'large';
  badgeCount?: number;
}

export interface M3RailExpandedSection {
  /** Optional 36-high section header row (label-large on-surface-variant). */
  header?: React.ReactNode;
  items: M3RailExpandedItem[];
}

export interface M3NavigationRailExpandedProps extends Omit<React.HTMLAttributes<HTMLElement>, 'style'> {
  type?: 'docked' | 'floating';
  alignment?: 'top' | 'middle';
  /** Sectioned form; use `items` for the single-section shorthand. */
  sections?: M3RailExpandedSection[];
  items?: M3RailExpandedItem[];
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  menuButton?: boolean;
  fab?: boolean;
  fabLabel?: string;
  reducedMotion?: boolean;
  ariaLabel?: string;
  node?: string;
  style?: React.CSSProperties;
}

export declare function M3NavigationRailExpanded(props: M3NavigationRailExpandedProps): JSX.Element;
export declare function M3RailSectionHeader(props: { children?: React.ReactNode; style?: React.CSSProperties }): JSX.Element;
export declare const RAIL_EXPANDED_MEASURED: Record<string, any>;
export declare const RAIL_EXPANDED_VARIANTS: Array<{
  node: string; type: 'docked' | 'floating'; alignment: 'top' | 'middle'; navItems: 3 | 4 | 5 | 6;
}>;
export declare function verifyRailExpanded(): {
  ok: boolean; count: number; uniqueNodes: number; frame: string; from: number; to: number;
};

export default M3NavigationRailExpanded;
