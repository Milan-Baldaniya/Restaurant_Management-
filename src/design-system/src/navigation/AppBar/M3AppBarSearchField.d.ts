import * as React from 'react';
import { M3ActionState } from './M3AppBarAction';
import { M3IconName } from '../../foundations/M3Icon';

export interface M3AppBarSearchFieldProps {
  /** Fill change only — never a shadow (ruling #39). */
  elevation?: 'flat' | 'on-scroll';
  alignment?: 'centered' | 'left aligned';
  placeholder?: string;
  showLeadingIcon?: boolean;
  showTrailingIcon?: boolean;
  trailingIcon?: M3IconName | string;
  state?: M3ActionState;
  /** Fills the row height instead of the standalone 56 dp search-bar height. */
  stretch?: boolean;
  value?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  style?: React.CSSProperties;
}
export declare const M3AppBarSearchField: React.FC<M3AppBarSearchFieldProps>;
export default M3AppBarSearchField;
