import type { Metadata } from 'next';
import CtaLab from './CtaLab';

// DELETE BEFORE LAUNCH. A test page for the WhatsApp and call-back buttons and the call-back form (docs/website/design/cta-leads.md). It is not
// part of the website: nothing links to it and search engines are told to stay away.
export const metadata: Metadata = { title: 'CTA lab', robots: { index: false, follow: false } };

export default function Page() {
  return <CtaLab />;
}
