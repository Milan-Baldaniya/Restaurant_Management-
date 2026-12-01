import * as React from 'react';

export interface M3DateTextFieldProps {
  label?: string;
  value?: string;
  /** A field given no `onChange` is rendered read-only, declared in the markup (#201). */
  placeholder?: string;
  /** Always rendered when present; announced via `aria-describedby`. Required when `invalid` (#147). */
  supportingText?: string;
  /** `focused` pins the ring for a spec sheet; real focus drives it otherwise. */
  state?: 'enabled' | 'focused';
  invalid?: boolean;
  /** The colour behind the floating label — it must match the surface the field sits on, because that
   *  opaque strip is what notches the outline. Defaults to `surface-container-high`. */
  surface?: string;
  id?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  style?: React.CSSProperties;
}
export declare const M3DateTextField: React.FC<M3DateTextFieldProps>;
export declare const DATE_FIELD_MEASURED: {
  height: number; radius: number; ringEnabled: number; ringFocused: number;
  labelLeft: number; labelTop: number; labelHeight: number;
  supportingTop: number; supportingHeight: number;
  inputTracking: string; labelTracking: string;
};
export default M3DateTextField;
