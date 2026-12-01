import './globals.css';
import '@/design-system/tokens/index.css';
import '@/styles/print.css';
import type { Metadata } from 'next';
import { Roboto, Noto_Sans_Devanagari, Noto_Sans_Gujarati, Roboto_Mono } from 'next/font/google';
import EmotionRegistry from './EmotionRegistry';

const roboto = Roboto({
  weight: ['400', '500', '700'],
  subsets: ['latin'],
  variable: '--font-latin',
  display: 'swap',
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  variable: '--font-devanagari',
  display: 'swap',
});

const gujarati = Noto_Sans_Gujarati({
  subsets: ['gujarati'],
  variable: '--font-gujarati',
  display: 'swap',
});

const robotoMono = Roboto_Mono({
  weight: ['400', '500'],
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Restaurant Management System',
  description: 'Enterprise M3 Multi-Script Restaurant Management Platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${roboto.variable} ${devanagari.variable} ${gujarati.variable} ${robotoMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Icon font: a ~50 KB subset served from this origin (was a 5 MB Google download). Preloaded so icons are
            ready with the first paint. Regenerate with `npm run icons` after adding an icon. */}
        <link rel="preload" href="/fonts/material-symbols-rounded.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        {/* The design system's plain and brand faces (tokens/fonts.css). Its @import does not survive the CSS pipeline, so
            without these links --md-ref-typeface-plain silently falls back to Roboto, which is 8-11% wider. */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Roboto+Flex:opsz,wght@8..144,100..1000&family=Roboto+Serif:opsz,wght@8..144,100..900&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Sans+Gujarati:wght@400;500;600;700&family=Roboto+Mono:wght@400;500&display=swap"
        />
      </head>
      <body suppressHydrationWarning style={{ fontSynthesis: 'none' }}>
        <EmotionRegistry>
          {children}
        </EmotionRegistry>
      </body>
    </html>
  );
}
