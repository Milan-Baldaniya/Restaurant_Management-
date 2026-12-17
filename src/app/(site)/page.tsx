import type { Metadata } from 'next';
import { getActiveBrandLogo } from '@/lib/seasonal-brand';
import { siteUrl } from '@/lib/site';
import { COPY } from '@/site/copy/hinglish';
import { Cta, Faces, Faq, Features, Footer, Plans, Proof, ReferenceHero, Screens } from '@/site/sections';
import { SiteShell } from '@/site/shell/SiteShell';

// The public website's home page remains noindex while it is a work in progress (D-06); launch flips that
// (design/d4-amendments.md). The owner-supplied banner is the current hero; the old Hero and Table 7 story stay off this page.
// ReferenceHero is followed by Faces (three clips), Features, Screens, Plans, Proof, CTA, FAQ and the footer.
// The shell owns the nav and the call-back dialog.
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

// The logo is date-aware, so an ISR refresh is enough to switch the server-rendered schema without a deployment.
export const revalidate = 3600;

// Structured data: only what is true today (who we are and where the site lives). No FAQPage, no SoftwareApplication, no ratings, no prices (gap audit G09).
function structuredData() {
  return JSON.stringify([
    { '@context': 'https://schema.org', '@type': 'Organization', name: 'Restonu', url: siteUrl(), logo: `${siteUrl()}${getActiveBrandLogo().light}` },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Restonu', url: siteUrl(), inLanguage: 'hi-Latn' },
  ]).replace(/</g, '\\u003c');
}

export default function Page() {
  return (
    <SiteShell halka="none">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData() }} />
      <main id="main">
        <ReferenceHero />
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
