import type { Metadata } from 'next';
import { siteUrl } from '@/lib/site';
import { COPY } from '@/site/copy/hinglish';
import { Cta, Faq, Footer, Hero, Plans } from '@/site/sections';
import { SiteShell } from '@/site/shell/SiteShell';
import Story from '@/site/story/Story';

// The public website's home page (D-A18 "Counter saaf" + Table 7's three calls; design/storyboard-counter-saaf.md). Still noindex while it is a work
// in progress (D-06); launch flips that (design/d4-amendments.md). Order: S1 Hero, S2-S4 the story (one scroll-driven stage), S5 Plans, S6 CTA, then the
// FAQ as a plain block, then the footer. The shell owns the call-back dialog and the order tracker; the hero draws the Halka switch.
const TITLE = 'Restonu: Restaurant ke liye QR menu aur order system';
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

export default function Page() {
  return (
    <SiteShell halka="none">
      <main id="main">
        <Hero />
        <Story />
        <Plans phonePlate={false} />
        <Cta phonePlate={false} />
        <Faq />
      </main>
      <Footer />
    </SiteShell>
  );
}
