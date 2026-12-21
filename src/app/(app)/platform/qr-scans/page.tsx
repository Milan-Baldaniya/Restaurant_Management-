import { Suspense } from 'react';
import type { Metadata } from 'next';
import { QrScansPage } from '@/components/platform/qr-scans/QrScansPage';

export const metadata: Metadata = { title: 'QR scans · Company portal' };

export default function Page() {
  // The period and the restaurant live in the address (useSearchParams), which needs a boundary above it.
  return (
    <Suspense fallback={null}>
      <QrScansPage />
    </Suspense>
  );
}
