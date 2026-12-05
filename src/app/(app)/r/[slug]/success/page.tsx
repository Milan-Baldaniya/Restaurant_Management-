import { Suspense } from 'react';
import { PortalSplash } from '@/components/guest/PortalSplash';
import { SuccessPage } from '@/components/guest/SuccessPage';

// /r/<slug>/success?order=<id>: the confirmation, and the live status of that order.
export default function Page() {
  return (
    <Suspense fallback={<PortalSplash />}>
      <SuccessPage />
    </Suspense>
  );
}
