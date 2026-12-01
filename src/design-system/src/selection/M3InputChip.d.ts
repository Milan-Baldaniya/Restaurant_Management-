import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';

/** The file's three configurations. The closing icon is its OWN axis, not a configuration (#158). */
export type M3InputChipConfiguration = 'label-only' | 'leading-icon' | 'avatar';
/** No `pressed`, no `disabled` — the kit ships neither (#70). A value is not a command. */
export type M3InputChipState = 'enabled' | 'hovered' | 'focused' | 'dragged';

export interface M3InputChipProps {
  configuration?: M3InputChipConfiguration;
  state?: M3InputChipState;
  selected?: boolean;
  /** The remove control. Its absence makes the chip unremovable — use deliberately. */
  showClosingIcon?: boolean;
  label?: string;
  /** The full value, when `label` is shortened. Names the remove button: "Remove Priya Patel". */
  value?: string;
  icon?: M3IconName | string;
  avatarSrc?: string;
  avatarMonogram?: string;
  /** Fires from the remove button only; the click never reaches the chip body. */
  onRemove?: () => void;
  onClick?: React.MouseEventHandler<HTMLSpanElement>;
  /** Drops the 48 dp target box — only inside a row that already guarantees 48 (#68). */
  bare?: boolean;
  style?: React.CSSProperties;
}
export declare const M3InputChip: React.FC<M3InputChipProps>;
export declare const INPUT_CHIP_MEASURED: {
  width: Record<M3InputChipConfiguration, Record<'true' | 'false', number>>;
  radius: Record<M3InputChipConfiguration, number>;
  avatarSize: number;
  leadingSize: number;
  closeSize: number;
};
export default M3InputChip;
