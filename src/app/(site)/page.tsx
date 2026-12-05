import type { Metadata } from 'next';

// The home page is blank on purpose: the first design was removed and the next one is made from scratch (docs/website/RESUME-HERE.md). It is
// kept out of search results until there is something to show; the kitchen, the back office and the demo restaurants have their own addresses.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function Page() {
  return <main id="main" />;
}
