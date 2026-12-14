'use client';

import * as React from 'react';
import Image from 'next/image';
import { FLAGS } from '@/lib/flags';
import { thumbOf } from '@/lib/media/thumb';
import { GuestImg } from './GuestImg';
import { ThinIcon } from './ThinIcon';

/** The plate's shadow: soft, falling to the right and down, in the shadow token (never a black literal). */
const PLATE_SHADOW = 'shadow-[4px_10px_20px_rgb(var(--md-sys-color-shadow-rgb)/0.32)]';
/** An empty plate seen from above: the same shadow, a lighter rim just inside the edge and a soft shade at the top of the well. */
const EMPTY_PLATE_SHADOW =
  'shadow-[4px_10px_20px_rgb(var(--md-sys-color-shadow-rgb)/0.32),inset_0_0_0_6px_rgb(var(--md-sys-color-on-primary-rgb)/0.10),inset_0_12px_28px_rgb(var(--md-sys-color-shadow-rgb)/0.35)]';

/**
 * The signature of the new guest menu (docs/menu/guest-v2-spec.md): a dish is a plate, a circle with a soft shadow. With a picture the picture fills the circle (a
 * library picture is already a round plate with a transparent outside; a restaurant's own 4:3 photo is cropped to the middle). Without one, or when the picture cannot
 * load, it is the SAME circle in the menu's raised deep tone with the category's icon on it, so a menu without pictures still looks finished.
 *
 * It takes the width of its parent (`w-full`, always square): the caller sizes the box. `sizes` tells the browser how wide the circle is drawn, so it does not fetch
 * more than it needs. The picture is decorative when the dish name is written next to it (`alt` empty); pass `alt` where it is the only name (the drawer).
 * Speed program, G3 (flag `GUEST_THUMBS`, off): with it on, a picture of the `media` bucket that has a small file next to it (`thumbOf`) is drawn through
 * `GuestImg` (a plain `<img>` with a `srcset` of the 480 px file and the original: the same picture in a smaller file, the browser takes the original on a dense screen);
 * a missing small file falls back to the original and then to the icon plate. The drawer (the picture with an `alt`) always keeps the original. With the flag off, or
 * for any other picture, this draws exactly what it drew before.
 * The colours are the menu's variables (`--menu-deep-raised`, `--menu-on-deep`), set on the page root and on the drawer; where they are not set (the back office's
 * picture library draws plates too) the brand's container roles stand in.
 */
export function PlateImage({
  src,
  icon,
  alt = '',
  sizes = '160px',
  priority = false,
  dimmed = false,
  iconSize = 48,
  flat = false,
  className = '',
}: {
  /** The dish's picture, or null for none. */
  src: string | null | undefined;
  /** A glyph name from the icon subset (the category's icon): drawn when there is no picture. */
  icon: string;
  alt?: string;
  sizes?: string;
  /** The first plates on the screen load at once; the rest are lazy. */
  priority?: boolean;
  /** A sold-out dish: the plate is drawn in grey. */
  dimmed?: boolean;
  iconSize?: number;
  /** No shadow (the plate lies flat on its ground). */
  flat?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);
  const shown = Boolean(src) && !failed;
  // The drawer is the only caller with an `alt` (the cards are decorative): it keeps the original file.
  const small = FLAGS.GUEST_THUMBS && shown && alt === '' && thumbOf(src) !== null;
  const iconPlate = shown
    ? ''
    : `bg-[color-mix(in_srgb,var(--menu-deep,rgb(var(--md-sys-color-primary-container-rgb)))_62%,rgb(var(--md-sys-color-shadow-rgb)))] text-[color:var(--menu-on-deep-muted,rgb(var(--md-sys-color-on-primary-container-rgb)))] ${dimmed ? 'opacity-60 grayscale' : ''}`;
  return (
    <span
      className={`relative block aspect-square w-full overflow-hidden rounded-full ${flat ? '' : shown ? PLATE_SHADOW : EMPTY_PLATE_SHADOW} ${iconPlate} ${className}`}
      data-testid="plate"
      data-plate={shown ? 'photo' : 'icon'}
    >
      {shown && small ? (
        <GuestImg
          src={src as string}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          onFailed={() => setFailed(true)}
          className={`object-cover ${dimmed ? 'grayscale' : ''}`}
        />
      ) : shown ? (
        <Image
          src={src as string}
          alt={alt}
          fill
          unoptimized
          sizes={sizes}
          priority={priority}
          onError={() => setFailed(true)}
          className={`object-cover ${dimmed ? 'grayscale' : ''}`}
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <ThinIcon name={icon} size={iconSize} />
        </span>
      )}
    </span>
  );
}
