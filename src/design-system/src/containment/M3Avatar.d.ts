import * as React from 'react';

export type M3AvatarStyle = 'avatar' | 'monogram' | 'check';

export interface M3AvatarProps {
  /** `check` is the SELECTED-STATE affordance, not an arbitrary-glyph slot (#219). */
  style?: M3AvatarStyle;
  src?: string;
  /** REQUIRED for `avatar` — alt is content, not decoration (#34). Pass `alt=""` only when the same
   *  name is already adjacent, e.g. a list row that names the person beside the face. */
  alt?: string;
  /** The full name. Becomes the monogram's `aria-label`: initials are a visual shorthand. */
  name?: string;
  /** Overrides the initials derived from `name`. */
  initials?: string;
  /** `check` only: announce it as an image in its own right. Off by default, because the row's
   *  `aria-selected` already carries the selection. */
  standalone?: boolean;
  /** Edge length; defaults to the kit's 40. */
  size?: number;
  sx?: React.CSSProperties;
}
export declare const M3Avatar: React.FC<M3AvatarProps>;
/** The 3 styles the .fig ships. The 30 `3D Avatars` are portrait ASSETS, not variants (#219). */
export declare const AVATAR_VARIANTS: M3AvatarStyle[];
export declare const AVATAR_MEASURED: { size: number; labelSize: number; labelLine: number; checkMark: number };
export default M3Avatar;
