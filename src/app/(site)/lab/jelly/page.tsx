import type { Metadata } from 'next';
import JellyLab from './JellyLab';

// A test page for the feel of taps, presses and hovers (docs/website/research/component-libraries-2026-12.md: our own spring system). It is not part
// of the website: nothing links to it, search engines are told to stay away, and it is deleted before launch.
export const metadata: Metadata = { title: 'Jelly lab', robots: { index: false, follow: false } };

export default function Page() {
  return <JellyLab />;
}
