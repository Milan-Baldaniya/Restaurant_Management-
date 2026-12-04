import type { Metadata } from 'next';
import { LandingPage } from '@/components/landing/LandingPage';
import { QrDemoCode } from '@/components/landing/QrDemoCode';
import en from '@/components/landing/copy/en';
import { siteUrl } from '@/lib/site';

// The home page: Restonu's own site for restaurant owners. It lives in the (site) group so that its share image and metadata belong to
// "/" alone and not to every screen of the product.
const base = siteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: { absolute: en.meta.title },
  description: en.meta.description,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: 'Restonu', title: en.meta.title, description: en.meta.description, url: '/' },
  twitter: { card: 'summary_large_image', title: en.meta.title, description: en.meta.description },
};

// Structured data for search engines, drawn from the same words the page shows (English: search engines read the server's HTML).
// There is no rating, review or price in it because the page has none.
const graph = [
  { '@type': 'Organization', '@id': `${base}/#org`, name: 'Restonu', url: base, logo: `${base}/brand/restonu-icon.png` },
  { '@type': 'WebSite', '@id': `${base}/#site`, name: 'Restonu', url: base, inLanguage: ['en', 'hi', 'gu'], publisher: { '@id': `${base}/#org` } },
  {
    '@type': 'SoftwareApplication',
    name: 'Restonu',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    description: en.meta.description,
    featureList: [...en.plans.free.items, ...en.plans.pro.items.slice(1)],
    publisher: { '@id': `${base}/#org` },
  },
  {
    '@type': 'FAQPage',
    mainEntity: en.faq.items.map((item) => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })),
  },
];

const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <LandingPage qr={<QrDemoCode />} />
    </>
  );
}
