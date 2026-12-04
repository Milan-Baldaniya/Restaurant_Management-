import QRCode from 'qrcode';
import { DEMO_QR_PATH, siteUrl } from '@/lib/site';

/**
 * The scannable QR code of the demo restaurant's table 5, drawn on the server so the QR library never reaches a visitor's phone. Like
 * the codes in the back office it is plain SVG in `currentColor` over a transparent ground, painted with the QR colour tokens (black on
 * white in every theme). A laptop visitor can scan it with a phone and land on the demo menu.
 */
export async function QrDemoCode() {
  const raw = await QRCode.toString(`${siteUrl()}${DEMO_QR_PATH}`, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' });
  const svg = raw.replace(/fill="[^"]*"/, 'fill="none"').replace(/stroke="[^"]*"/, 'stroke="currentColor"');
  return (
    <div
      className="aspect-square w-full rounded-m3-md bg-qr-bg text-qr-fg [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
      // The markup is produced by the QR library from a fixed address, never from visitor input.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
