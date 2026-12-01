import * as React from 'react';

/** `display` = the dial's 57/64 cell (no label in the file) · `input` = the 45/52 field with a label. */
export type M3TimeFieldVariant = 'display' | 'input';

export interface M3TimeFieldProps {
  variant?: M3TimeFieldVariant;
  /** `focused` pins the focus ring for a spec sheet; real focus drives it otherwise. */
  state?: 'enabled' | 'focused';
  /** Which of the pair is active. The file ships only false | true — no hover, pressed or disabled. */
  selected?: boolean;
  value?: string;
  /** The `display` variant is always READ-ONLY: in the dial, the hour and minute cells are a
   *  radiogroup the dial edits (#197), not fields you type into. A field given no `onChange` is
   *  read-only too — declared in the markup rather than left for React to impose silently. */
  /** Always required: `display` renders it visually hidden, `input` shows it beneath the field. */
  label?: string;
  /** Announced through `aria-describedby` so the accepted format is available before an error. */
  format?: string;
  invalid?: boolean;
  /** Says what is wrong. Required when `invalid` — colour cannot carry it (#147). */
  supportingText?: string;
  id?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  style?: React.CSSProperties;
}
export declare const M3TimeField: React.FC<M3TimeFieldProps>;
/** The 4 [variant, selected] pairs the .fig ships. */
export declare const TIME_FIELD_VARIANTS: Array<[M3TimeFieldVariant, boolean]>;
export declare const TIME_FIELD_MEASURED: {
  display: { width: number; height: number; fontSize: number; lineHeight: number };
  input: { width: number; height: number; fontSize: number; lineHeight: number; padBlock: number; padInline: number; gap: number };
  focusInset: number; focusRadius: number; selectedRing: number; labelTracking: string;
};
export default M3TimeField;
