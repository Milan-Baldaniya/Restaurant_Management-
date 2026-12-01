import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CustomersPage } from '@/components/platform/CustomersPage';

export const metadata: Metadata = { title: 'Customers · Company portal' };

export default function Page() {
  // The page keeps its filters in the address (useSearchParams), which needs a boundary above it.
  return (
    <Suspense fallback={null}>
      <CustomersPage />
    </Suspense>
  );
}
