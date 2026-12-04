import './globals.css';
import '@/design-system/tokens/index.css';
import '@/styles/print.css';
import type { Metadata } from 'next';
import { Noto_Sans_Devanagari, Noto_Sans_Gujarati, Roboto_Flex, Roboto_Mono, Roboto_Serif } from 'next/font/google';
import { BRAND_FIRST_PAINT_CSS } from '@/design-system/theme/brand-css';
import EmotionRegistry from './EmotionRegistry';

// Every face is served from this site (next/font), so no request waits on fonts.googleapis.com, and each is fetched only when text in
// it is first drawn. Only Roboto Flex, the face of all interface text, is preloaded: the page used to preload two Indic faces (about
// 230 KB) and pull the full variable Roboto Serif (about 150 KB) through render-blocking links, 857 KB of fonts in all. The families
// are reached through the --md-ref-typeface-* tokens (tokens/fonts.css, tokens/scripts.css).
const flex = Roboto_Flex({ subsets: ['latin'], axes: ['opsz'], display: 'swap', variable: '--font-flex' });
// The brand serif, for large headlines only, in its one weight.
const serif = Roboto_Serif({ subsets: ['latin'], weight: '400', display: 'swap', variable: '--font-serif', preload: false });
const mono = Roboto_Mono({ subsets: ['latin'], weight: ['400', '500'], display: 'swap', variable: '--font-mono', preload: false });
// Hindi and Gujarati: two static weights each (a variable file is larger), loaded through unicode-range only for those scripts.
const devanagari = Noto_Sans_Devanagari({ subsets: ['devanagari'], weight: ['400', '700'], display: 'swap', variable: '--font-devanagari', preload: false });
const gujarati = Noto_Sans_Gujarati({ subsets: ['gujarati'], weight: ['400', '700'], display: 'swap', variable: '--font-gujarati', preload: false });

export const metadata: Metadata = {
  title: 'Restonu',
  description: 'Scan. Explore. Enjoy. QR menus and ordering for restaurants.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${flex.variable} ${serif.variable} ${mono.variable} ${devanagari.variable} ${gujarati.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* The brand colour for the first paint, until the theme script has taken over (see design-system/theme/brand-css.ts). */}
        <style id="brand-first-paint" dangerouslySetInnerHTML={{ __html: BRAND_FIRST_PAINT_CSS }} />
        {/* Icon font: a ~50 KB subset served from this origin (was a 5 MB Google download). Preloaded so icons are
            ready with the first paint. Regenerate with `npm run icons` after adding an icon. */}
        <link rel="preload" href="/fonts/material-symbols-rounded.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body suppressHydrationWarning style={{ fontSynthesis: 'none' }}>
        <EmotionRegistry>
          {children}
        </EmotionRegistry>
      </body>
    </html>
  );
}
