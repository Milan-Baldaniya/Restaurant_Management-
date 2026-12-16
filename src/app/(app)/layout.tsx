import './globals.css';
import '@/design-system/tokens/index.css';
import '@/styles/print.css';
import type { Metadata, Viewport } from 'next';
import { Noto_Sans_Devanagari, Noto_Sans_Gujarati, Roboto_Flex, Roboto_Mono, Roboto_Serif } from 'next/font/google';
import { BRAND_FIRST_PAINT_CSS } from '@/design-system/theme/brand-css';
import { SpeedInsights } from '@vercel/speed-insights/next';
import EmotionRegistry from './EmotionRegistry';

// Every face is served from this site (next/font), so no request waits on fonts.googleapis.com, and each is fetched only when text in
// it is first drawn. Only the two Latin faces the first screen shows are preloaded, Roboto Flex (all interface text) and Roboto Serif
// (the home headline): the page used to preload two Indic faces (about 230 KB) and pull the full variable Roboto Serif (about
// 150 KB) through render-blocking links, 857 KB of fonts in all. The families are reached through the --md-ref-typeface-* tokens
// (tokens/fonts.css, tokens/scripts.css).
const flex = Roboto_Flex({ subsets: ['latin'], axes: ['opsz'], display: 'swap', variable: '--font-flex' });
// The brand serif, for large headlines only, in its one weight. It is the home page headline's face, so it is preloaded; and it is
// `optional`: if it has not arrived within a moment of the first paint, the headline keeps its metric-matched fallback for that visit
// (and the font is cached for the next one) instead of repainting later, which Lighthouse counts as the page's Largest Contentful Paint.
const serif = Roboto_Serif({ subsets: ['latin'], weight: '400', display: 'optional', variable: '--font-serif' });
const mono = Roboto_Mono({ subsets: ['latin'], weight: ['400', '500'], display: 'swap', variable: '--font-mono', preload: false });
// Hindi and Gujarati: two static weights each (a variable file is larger), loaded through unicode-range only for those scripts.
const devanagari = Noto_Sans_Devanagari({ subsets: ['devanagari'], weight: ['400', '700'], display: 'swap', variable: '--font-devanagari', preload: false });
const gujarati = Noto_Sans_Gujarati({ subsets: ['gujarati'], weight: ['400', '700'], display: 'swap', variable: '--font-gujarati', preload: false });

export const metadata: Metadata = {
  title: 'Restonu',
  description: 'Scan. Explore. Enjoy. QR menus and ordering for restaurants.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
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
