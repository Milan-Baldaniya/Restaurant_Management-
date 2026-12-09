'use client';

import * as React from 'react';
import Image from 'next/image';
import { EntIcon } from '@/design-system/ent';

/**
 * The signature of the new guest menu (docs/menu/guest-v2-spec.md): a dish is a plate, a circle. With a picture the picture fills the circle (a library
 * picture is already a round plate on a flat dark ground; a restaurant's own photo is cropped to the middle). Without one, or when the picture cannot load,
 * it is the SAME circle in the brand's container tone with the category's icon, so a menu without pictures still looks finished.
 *
 * It takes the width of its parent (`w-full`, always square): the caller sizes the box. `sizes` tells the browser how wide the circle is drawn, so it does not
 * fetch more than it needs. The picture is decorative when the dish name is written next to it (`alt` empty); pass `alt` where it is the only name (the sheet).
 */
export function PlateImage({
  src,
  icon,
  alt = '',
  sizes = '160px',
  priority = false,
  dimmed = false,
  iconSize = 48,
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
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);
  const shown = Boolean(src) && !failed;
  return (
    <span className={`relative block aspect-square w-full overflow-hidden rounded-full ${shown ? '' : 'bg-primary-container text-on-primary-container'} ${className}`} data-testid="plate" data-plate={shown ? 'photo' : 'icon'}>
      {shown ? (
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
          <EntIcon name={icon} size={iconSize} />
        </span>
      )}
    </span>
  );
}
