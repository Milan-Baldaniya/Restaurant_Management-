import * as React from 'react';

export type M3CheckboxType =
  | 'unselected' | 'selected' | 'indeterminate'
  | 'error-unselected' | 'error-selected' | 'error-indeterminate';

export type M3CheckboxState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'disabled';

export interface M3CheckboxProps {
  type?: M3CheckboxType;
  /** `enabled` tracks the pointer; any other value pins the visual state for a spec sheet. */
  state?: M3CheckboxState;
  /** Supply a label wherever possible — the whole row then becomes the ≥ 48 dp target (#67). */
  label?: string;
  supportingText?: string;
  onChange?: (next: boolean) => void;
  id?: string;
  style?: React.CSSProperties;
}
export declare const M3Checkbox: React.FC<M3CheckboxProps>;
export declare const CHECKBOX_MEASURED: { box: number; boxRadius: number; strokeWidth: number };
export declare const CHECKBOX_TYPES: M3CheckboxType[];
export declare const CHECKBOX_STATES: M3CheckboxState[];
export default M3Checkbox;
