import * as React from 'react';

export type M3TextFieldVariant = 'outlined' | 'filled';
export type M3TextFieldState = 'enabled' | 'hovered' | 'focused' | 'error' | 'disabled';
export type M3TextFieldConfig = 'input' | 'label' | 'placeholder';

/** The kit's Text fields — the full 120 cross product (52798:24374…25720): Style ×2 × State ×5 ×
 *  Text configurations ×3 × Leading ×2 × Trailing ×2. Container 210×56 r4 with the 20-high
 *  supporting row below. Outlined borders: 1px outline / 1px on-surface hovered / 3px primary
 *  focused / 1px error / on-surface .12 disabled; the floating label sits on a surface chip.
 *  Filled: surface-container-highest, bottom active indicator (1px on-surface → 3px primary
 *  focused), hover layer .08. Trailing glyph is `Cancel`; the error state swaps it for `Error`.
 *  Live (unpinned) it is a REAL <input> — focus floats the label, typing updates the value. */
export interface M3TextFieldProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style' | 'onChange'> {
  variant?: M3TextFieldVariant;
  /** Pin a kit state (specimens) — pair with `config`. Omit for the live input. */
  state?: M3TextFieldState;
  config?: M3TextFieldConfig;
  label?: string;
  value?: string;
  placeholder?: string;
  supportingText?: string;
  showSupporting?: boolean;
  /** true → the kit's `Search`; or any glyph name. */
  leadingIcon?: boolean | string;
  /** true → the kit's `Cancel`; the error state swaps in `Error`. */
  trailingIcon?: boolean | string;
  error?: boolean;
  disabled?: boolean;
  onChange?: (value: string) => void;
  onTrailingClick?: () => void;
  node?: string;
  ariaLabel?: string;
  style?: React.CSSProperties;
}

export declare function M3TextField(props: M3TextFieldProps): JSX.Element;

export declare const TEXTFIELD_MEASURED: Record<string, any>;
export declare const TEXTFIELD_STATES: M3TextFieldState[];
export declare const TEXTFIELD_CONFIGS: M3TextFieldConfig[];
export declare const TEXTFIELD_VARIANTS: Array<{
  node: string; variant: M3TextFieldVariant; state: M3TextFieldState;
  config: M3TextFieldConfig; leading: boolean; trailing: boolean;
}>;
export declare function verifyTextField(): {
  ok: boolean; count: number; uniqueNodes: number; frame: string; crossProduct: boolean;
};

export default M3TextField;
