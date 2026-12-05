import type { Metadata } from 'next';
import ShellLab from './ShellLab';

// DELETE BEFORE LAUNCH. A test page for the site's frame (src/site/shell, step B2): the skip link, the top bar, the order tracker (the dock on a
// phone, the rail from 768 px), the persistent CTA and the Halka switch, around stand-in sections that carry the real attributes. It is not part of
// the website: nothing links to it and search engines are told to stay away.
export const metadata: Metadata = { title: 'Shell lab', robots: { index: false, follow: false } };

export default function Page() {
  return <ShellLab />;
}
