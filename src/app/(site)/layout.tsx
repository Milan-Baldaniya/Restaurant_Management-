import '@/site/tokens.css';
import './site.css';
import type { Metadata, Viewport } from 'next';
import { fontBody, fontDisplay } from '@/site/fonts';
import { MOTION_BOOT_SCRIPT } from '@/site/shell/motionMode';

// The public website has its own root layout: no Material 3 tokens, no MUI/Emotion, no Roboto, no theme or locale providers.
// The product's screens (back office, kitchen, guest menu) keep theirs in `(app)/layout.tsx`. Two root layouts means a link between
// the two is a full page load, which is right here: the site never links into the product (docs/website/01-decisions.md D-02).
// The language is Hinglish (Hindi written in Latin letters), D-03.
export const metadata: Metadata = {
  title: 'Restonu',
  description: 'Scan. Explore. Enjoy. QR menus and ordering for restaurants.',
};

// Light only for launch (design-system-site.md D4.23): native controls, scrollbars and the dialog stay light under an OS dark setting.
export const viewport: Viewport = { colorScheme: 'light' };

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the inline script below writes <html data-motion> before React hydrates (the same trade next-themes makes).
    <html lang="hi-Latn" className={`${fontDisplay.variable} ${fontBody.variable}`} suppressHydrationWarning>
      <head>
        {/* Halka mode: the stored choice, else the phone's reduced-motion setting, written BEFORE first paint so the full tier never flashes (D4.45). */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT_SCRIPT }} />
      </head>
      {/* Browser extensions can add attributes to <body> before React hydrates; suppress only that root-node noise. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
