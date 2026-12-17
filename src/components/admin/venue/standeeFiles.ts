'use client';

import { getActiveBrandLogo } from '../../../lib/seasonal-brand';
import { STANDEE, standeeSvg, type StandeeAssets } from './standee';
import { venueLogoForFile } from './venueLogo';

// The standee as a file: the SVG with its logo and its two fonts written into it (so it opens the same anywhere, a print shop's computer included), and the PNG
// drawn from that SVG at 1200 x 1800 pixels, which is exactly 4 x 6 inches at 300 dpi.

async function dataUri(path: string, type: string): Promise<string> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`could not read ${path}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${type};base64,${btoa(binary)}`;
}

let assets: { file: string; promise: Promise<StandeeAssets> } | null = null;

/** The logo and the three fonts as data, read once (about 170 KB). */
export function standeeAssets(): Promise<StandeeAssets> {
  const logo = getActiveBrandLogo();
  if (!assets || assets.file !== logo.file) {
    const promise = Promise.all([dataUri(logo.light, 'image/png'), dataUri('/fonts/standee/oswald-700.woff2', 'font/woff2'), dataUri('/fonts/standee/montserrat-500.woff2', 'font/woff2'), dataUri('/fonts/standee/baloo-bhai-2-gujarati.woff2', 'font/woff2')])
      .then(([logoData, oswald, montserrat, baloo]) => ({ logo: logoData, oswald, montserrat, baloo }))
      .catch((error) => {
        assets = null;
        throw error;
      });
    assets = { file: logo.file, promise };
  }
  return assets.promise;
}

/** The standee's SVG file text. */
export async function standeeFileMarkup(url: string, label: string, venue?: { name: string; logoUrl?: string | null }): Promise<string> {
  const [assets, logo] = await Promise.all([standeeAssets(), venueLogoForFile(venue?.logoUrl)]);
  return standeeSvg({ url, label, venue: venue ? { name: venue.name, logo } : undefined, mode: 'file', assets });
}

export const standeeSvgBlob = (markup: string) => new Blob([markup], { type: 'image/svg+xml' });

/** The standee drawn onto a 1200 x 1800 canvas and saved as PNG (a scale of 2 gives 2400 x 3600). */
export async function standeePngBlob(markup: string, scale = 1): Promise<Blob> {
  const href = URL.createObjectURL(standeeSvgBlob(markup));
  try {
    const image = new Image();
    image.src = href;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = STANDEE.width * scale;
    canvas.height = STANDEE.height * scale;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    // A font written into an SVG that is used as a picture can arrive a moment after the picture decodes: draw once more when it has.
    await new Promise((resolve) => window.setTimeout(resolve, 60));
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('png'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(href);
  }
}
