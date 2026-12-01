import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';
import { M3NavBarItemBadge, M3NavBarItemOrientation } from './M3NavBarItem';

export interface M3NavigationBarProps extends Omit<React.HTMLAttributes<HTMLElement>, 'style'> {
  /** The kit's two row groups: 'vertical' items (compact 412 bar, 3-5 destinations) or
   *  'horizontal' items (wide 741 bar, pad-inline 160, 3-6 destinations). */
  orientation?: M3NavBarItemOrientation;
  items?: Array<{ label: string; icon?: M3IconName; badge?: M3NavBarItemBadge; badgeCount?: number }>;
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  ariaLabel?: string;
  reducedMotion?: boolean;
  node?: string;
  style?: React.CSSProperties;
}

export declare const NAVBAR_MEASURED: {
  height: number;
  vertical: { width: number; padInline: number };
  horizontal: { width: number; padInline: number };
};
export declare const NAVBAR_VARIANTS: Array<{ node: string; orientation: M3NavBarItemOrientation; navItems: number }>;
export declare function verifyNavigationBar(): { ok: boolean; count: number; uniqueNodes: number; vertical: number; horizontal: number };
export declare function M3NavigationBar(props: M3NavigationBarProps): React.ReactElement;
export default M3NavigationBar;
