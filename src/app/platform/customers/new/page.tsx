import type { Metadata } from 'next';
import { NewCustomerPage } from '@/components/platform/NewCustomerPage';

export const metadata: Metadata = { title: 'Add customer · Company portal' };

export default function Page() {
  return <NewCustomerPage />;
}
