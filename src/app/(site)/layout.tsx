import './site.css';
import type { Metadata } from 'next';

// The public website has its own root layout: no Material 3 tokens, no MUI/Emotion, no Roboto, no theme or locale providers.
// The product's screens (back office, kitchen, guest menu) keep theirs in `(app)/layout.tsx`. Two root layouts means a link between
// the two is a full page load, which is right here: the site never links into the product (docs/website/01-decisions.md D-02).
// The language is Hinglish (Hindi written in Latin letters), D-03.
export const metadata: Metadata = {
  title: 'Restonu',
  description: 'Scan. Explore. Enjoy. QR menus and ordering for restaurants.',
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi-Latn">
      <body>{children}</body>
    </html>
  );
}
