import { Suspense } from 'react';
import type { Metadata } from 'next';
import ShowcaseRoute from '@/design-system/ent/showcase/ShowcaseRoute';

export const metadata: Metadata = { title: 'Enterprise M3 showcase', robots: { index: false }, icons: { icon: 'data:,' } };

// Full-viewport render of the Enterprise M3 "Kitchen sink" app (ported from showcase/app.html). It is loaded in an <iframe> by the
// Kitchen sink card, because the app's window-size class comes from its own viewport width. See ShowcaseRoute for the query contract.
export default function ShowcaseAppPage() {
  return (
    <Suspense fallback={null}>
      <ShowcaseRoute />
    </Suspense>
  );
}
