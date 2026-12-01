import * as React from 'react';

export type M3ModalDateType = 'day' | 'year' | 'full-screen-range';

export interface M3ModalDatePickerProps {
  type?: M3ModalDateType;
  year?: number;
  /** 0-indexed, as `Date` uses. */
  month?: number;
  today?: number;
  selected?: number;
  /** Range variant: the end day. */
  rangeEnd?: number | null;
  supportingText?: string;
  onCancel?: () => void;
  onConfirm?: (value: number | [number, number | null]) => void;
  id?: string;
  style?: React.CSSProperties;
}
/** Composes M3CalendarMonth, M3YearCell, M3MenuButton, M3Button and M3IconButton — nothing is redrawn.
 *  Adds the composition contracts: role=dialog + aria-modal, labelled by its headline, a real focus
 *  trap, Escape to cancel, and a Day ⇄ Year switch that changes what the dialog contains. */
export declare const M3ModalDatePicker: React.FC<M3ModalDatePickerProps>;
export declare const MODAL_DATE_VARIANTS: M3ModalDateType[];
export declare const MODAL_DATE_MEASURED: {
  width: number; dayHeight: number; headerHeight: number; radius: number;
  headerPad: { top: number; right: number; bottom: number; left: number };
  labelDateGap: number; actionsPad: { block: number; inline: number };
  supportingTracking: string; hairline: number;
};
export default M3ModalDatePicker;
