import * as React from 'react';

export type M3AppBarContentSize = 'sm' | 'md' | 'lg' | 'avatar' | 'thumbnail';

export interface M3AppBarContentProps {
  /** `sm | md | lg` are the text blocks; `avatar` and `thumbnail` are the two non-text blocks. */
  size?: M3AppBarContentSize;
  /** Text blocks only. */
  alignment?: 'centered' | 'left';
  headline?: string;
  showSupportingText?: boolean;
  supportingText?: string;
  /** `avatar` fallback when no `avatarSrc` is given — the kit's monogram variant. */
  monogram?: string;
  avatarSrc?: string;
  /** `thumbnail` bitmap. Path resolves against the consuming page, so pass it explicitly. */
  thumbnailSrc?: string;
  /** Adds a tab stop on a truncated title so focus can reveal the full string. */
  focusableTitle?: boolean;
  style?: React.CSSProperties;
}
export declare const M3AppBarContent: React.FC<M3AppBarContentProps>;
export declare const APPBAR_MEASURED: { thumbnailWidth: number };
export default M3AppBarContent;
