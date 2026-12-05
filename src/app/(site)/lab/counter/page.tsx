import type { Metadata } from 'next';
import CounterLab from './CounterLab';

// DELETE BEFORE LAUNCH. A test page for spike S2, the "Counter saaf" scroll stage (docs/website/design/storyboard-counter-saaf.md): stand-in art,
// the real scroll feel. It is not part of the website: nothing links to it and search engines are told to stay away.
export const metadata: Metadata = { title: 'Counter lab', robots: { index: false, follow: false } };

export default function Page() {
  return <CounterLab />;
}
