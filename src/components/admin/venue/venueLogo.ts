'use client';

import * as React from 'react';
import type { VenueLogo } from './standee';

// The restaurant's logo for the standee's header. The card decides between the logo and the name by the logo's real shape (a wide mark is used, a squarish one is not),
// so the logo is loaded and measured first; until it has been, the card shows the name.

const measured = new Map<string, Promise<VenueLogo | null>>();

/** Loads a picture and reports its address and natural size, or null when it cannot be loaded. Remembered per address. */
export function measureLogo(url: string): Promise<VenueLogo | null> {
  let known = measured.get(url);
  if (!known) {
    known = new Promise<VenueLogo | null>((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image.naturalWidth > 0 && image.naturalHeight > 0 ? { href: url, width: image.naturalWidth, height: image.naturalHeight } : null);
      image.onerror = () => resolve(null);
      image.src = url;
    });
    measured.set(url, known);
  }
  return known;
}

/** The logo at `url` once it has loaded (null before, and for no address or a picture that does not load). */
export function useVenueLogo(url: string | null | undefined): VenueLogo | null {
  const [logo, setLogo] = React.useState<VenueLogo | null>(null);
  React.useEffect(() => {
    if (!url) {
      setLogo(null);
      return;
    }
    let cancelled = false;
    void measureLogo(url).then((found) => {
      if (!cancelled) setLogo(found);
    });
    return () => {
      cancelled = true;
    };
  }, [url]);
  return logo;
}

/** The logo as a data URI with its size, for a file that must open anywhere (null when it cannot be read: the card then shows the name). */
export async function venueLogoForFile(url: string | null | undefined): Promise<VenueLogo | null> {
  if (!url) return null;
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    const href = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    const image = new Image();
    image.src = href;
    await image.decode();
    return image.naturalWidth > 0 && image.naturalHeight > 0 ? { href, width: image.naturalWidth, height: image.naturalHeight } : null;
  } catch {
    return null;
  }
}
