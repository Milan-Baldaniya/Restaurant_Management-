import { Suspense } from 'react';
import { EntryPage } from '@/components/guest/EntryPage';
import { PortalSplash } from '@/components/guest/PortalSplash';

// The page behind a table's QR code: /r/<slug>?menu=v2&table=5 (or ?table=parcel). It resolves the restaurant and table, then moves on.
export default function Page() {
  return (
    <Suspense fallback={<PortalSplash />}>
      <EntryPage />
    </Suspense>
  );
}
