import * as React from 'react';

export type M3RadioState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'disabled';

export interface M3RadioProps {
  /** Owned by the caller — never inferred from a variant name (#148). */
  checked?: boolean;
  /** `enabled` tracks the pointer; any other value pins the visual state for a spec sheet. */
  state?: M3RadioState;
  /** With a label the WHOLE ROW becomes the ≥48 dp target (#100/#67). */
  label?: string;
  supportingText?: string;
  value?: string | number;
  name?: string;
  onChange?: (value: any) => void;
  tabIndex?: number;
  inputRef?: React.Ref<any>;
  style?: React.CSSProperties;
}
export declare const M3Radio: React.FC<M3RadioProps>;

export interface M3RadioOption {
  value: string | number;
  label: string;
  supportingText?: string;
  disabled?: boolean;
}

export interface M3RadioGroupProps {
  options?: M3RadioOption[];
  value?: string | number;
  onChange?: (value: any) => void;
  label?: string;
  /** Group-level only — there is no per-radio error variant (#99). Requires `supportingText`:
   *  colour alone is not a valid error signal, because error and primary collapse in HC (#147). */
  error?: boolean;
  supportingText?: string;
  required?: boolean;
  orientation?: 'vertical' | 'horizontal';
  name?: string;
  style?: React.CSSProperties;
}
export declare const M3RadioGroup: React.FC<M3RadioGroupProps>;
export declare const RADIO_MEASURED: { target: number; container: number; glyph: number };
export default M3Radio;
