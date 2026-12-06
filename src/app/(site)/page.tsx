import type { Metadata } from 'next';
import { siteUrl } from '@/lib/site';
import { COPY } from '@/site/copy/hinglish';
import { Cta, Faces, Faq, Features, Footer, Hero, Plans, Proof, Screens } from '@/site/sections';
import { SiteShell } from '@/site/shell/SiteShell';
import Story from '@/site/story/Story';

// The public website's home page (D-A18 "Counter saaf" + Table 7's three calls; design/storyboard-counter-saaf.md). Still noindex while it is a work
// in progress (D-06); launch flips that (design/d4-amendments.md). Order (D-29, D-30, D-35): Hero, the story (one
// scroll-driven stage), Faces (three clips), Features (9 cards that perform), Screens (product UI in tabs), Plans, Proof ("hum bana ke denge"), CTA, the FAQ as a plain block,
// then the footer. The shell owns the nav, the call-back dialog and the order tracker (which leaves after the story, D-32).
const TITLE = 'Restonu: Restaurant ke liye QR menu, order aur POS system';
const DESCRIPTION = COPY.hero.line;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: 'Restonu', title: TITLE, description: DESCRIPTION, url: '/' },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
  robots: { index: false, follow: false },
};

// Structured data: only what is true today (who we are and where the site lives). No FAQPage, no SoftwareApplication, no ratings, no prices (gap audit G09).
const STRUCTURED_DATA = JSON.stringify([
  { '@context': 'https://schema.org', '@type': 'Organization', name: 'Restonu', url: siteUrl(), logo: `${siteUrl()}/brand/restonu-logo.png` },
  { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Restonu', url: siteUrl(), inLanguage: 'hi-Latn' },
]).replace(/</g, '\\u003c');

export default function Page() {
  return (
    <SiteShell halka="none">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: STRUCTURED_DATA }} />
      <main id="main">
        <Hero />
        <Story />
        <Faces />
        <Features />
        <Screens />
        <Plans phonePlate={false} />
        <Proof />
        <Cta />
        <Faq />
      </main>
      <Footer />
    </SiteShell>
  );
}
