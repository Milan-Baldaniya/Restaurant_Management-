import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CustomerDetailPage } from '@/components/platform/CustomerDetailPage';

export const metadata: Metadata = { title: 'Customer · Company portal' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={null}>
      <CustomerDetailPage id={id} />
    </Suspense>
  );
}
