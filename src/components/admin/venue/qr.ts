'use client';

import * as React from 'react';
import QRCode from 'qrcode';
import type { AdminTable } from '@/lib/services/types';

/** The link a table's QR code opens. `?table=` is the number, or the word "parcel" for takeaway. */
export function tableUrl(origin: string, slug: string, table: AdminTable): string {
  return `${origin}/r/${slug}?table=${table.number === 0 ? 'parcel' : table.number}&t=${table.qrToken}`;
}

// The drawn code is plain SVG in `currentColor` over a transparent ground, so a page paints it with the QR colour tokens
// (black on white in every theme, dark included) and a download paints it with their resolved values.
const cache = new Map<string, string>();

export async function qrMarkup(url: string): Promise<string> {
  const known = cache.get(url);
  if (known) return known;
  const raw = await QRCode.toString(url, { type: 'svg', margin: 4, errorCorrectionLevel: 'M' });
  const svg = raw.replace(/fill="[^"]*"/, 'fill="none"').replace(/stroke="[^"]*"/, 'stroke="currentColor"');
  cache.set(url, svg);
  return svg;
}

/** The QR code for a link as SVG markup, or null for the instant before it is drawn. Codes already drawn are returned at once. */
export function useQrMarkup(url: string): string | null {
  const [svg, setSvg] = React.useState<string | null>(() => cache.get(url) ?? null);
  React.useEffect(() => {
    let cancelled = false;
    void qrMarkup(url).then((markup) => {
      if (!cancelled) setSvg(markup);
    });
    return () => {
      cancelled = true;
    };
  }, [url]);
  return svg;
}

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** A file that opens anywhere: sized, with the QR tokens' own colours written in instead of `currentColor`. */
export function standaloneSvg(markup: string, size = 1024): string {
  return markup
    .replace('<svg ', `<svg width="${size}" height="${size}" `)
    .replace('fill="none"', `fill="${token('--md-domain-qr-bg')}"`)
    .replace('stroke="currentColor"', `stroke="${token('--md-domain-qr-fg')}"`);
}

/** The code drawn onto a square canvas and saved as PNG. */
export async function qrPng(markup: string, size = 1024): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([standaloneSvg(markup, size)], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    canvas.getContext('2d')!.drawImage(image, 0, 0, size, size);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('png'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Hands a file to the browser's download. */
export function saveFile(blob: Blob, filename: string) {
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export const svgBlob = (markup: string) => new Blob([standaloneSvg(markup)], { type: 'image/svg+xml' });

export const tableFilename = (slug: string, number: number, extension: 'svg' | 'png') => `${slug}-${number === 0 ? 'parcel' : `table-${number}`}.${extension}`;
