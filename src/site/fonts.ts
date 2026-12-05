import { Imbue, Onest } from 'next/font/google';

// The site's two families (docs/website/design/design-system-site.md D4.5, D4.6, D4.10): Imbue for display, Onest for everything else, no third
// family. Both are SIL OFL 1.1 and next/font serves them from our own domain (no request to Google from the visitor's browser). Only the Latin
// subset is fetched (Hinglish is Latin letters; the Indic scripts come with Hindi and Gujarati, D4.13). Each gets a size-adjusted fallback face
// (next/font's `adjustFontFallback`, on by default for Google fonts), so the swap does not shift the layout.
//
// Imbue is preloaded: the h1 is the LCP and it is set in Imbue. Its file keeps the `opsz` axis (10 to 100) because the look was judged at opsz
// 100, but next/font cannot pin an axis: the pin is CSS (`--display-opsz` in tokens.css, applied by the display roles in site.css). Its weights
// (300 for display, 600 on the one phrase "Ab yeh hai") are served by the variable wght axis, so there is one file, not one per weight.
// Onest (400, 500, 600, 800) is also one variable file, fetched on first use with no preload hint.
//
// The two Q-pass levers, kept out of v1 on purpose (D-07): `display: 'optional'` for Imbue if the throttled profile shows a visible swap, and
// the wght-only Imbue file (no `axes`, opsz fixed at its default of 10) to save about 15 KB.
//
// Applied in src/app/(site)/layout.tsx: <html lang="hi-Latn" className={`${fontDisplay.variable} ${fontBody.variable}`}>.

export const fontDisplay = Imbue({
  subsets: ['latin'],
  axes: ['opsz'],
  display: 'swap',
  preload: true,
  adjustFontFallback: true,
  variable: '--font-display',
});

export const fontBody = Onest({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  adjustFontFallback: true,
  variable: '--font-body',
});
