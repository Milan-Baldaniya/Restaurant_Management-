import * as React from 'react';
import { M3ActionState } from './M3AppBarAction';
import { M3IconName } from '../../foundations/M3Icon';

export interface M3BottomAppBarAction {
  icon: M3IconName | string;
  label: string;
}

/**
 * @deprecated Shipped but superseded — use the docked toolbar (`Toolbar`, configuration="docked").
 * DISCREPANCIES #13. Kept so existing screens keep working; excluded from new work.
 */
export interface M3BottomAppBarProps {
  /** Kit axis: how many leading actions show. */
  icons?: '1' | '2' | '3' | '4';
  showFAB?: boolean;
  actions?: M3BottomAppBarAction[];
  fabIcon?: M3IconName | string;
  fabLabel?: string;
  actionState?: M3ActionState;
  onFabClick?: React.MouseEventHandler<HTMLButtonElement>;
  style?: React.CSSProperties;
}
/** @deprecated Use the docked toolbar — DISCREPANCIES #13. */
export declare const M3BottomAppBar: React.FC<M3BottomAppBarProps>;
export default M3BottomAppBar;
