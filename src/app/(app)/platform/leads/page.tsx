import type { Metadata } from 'next';
import { PlatformLeadsPage } from '@/components/platform/leads/PlatformLeadsPage';

export const metadata: Metadata = { title: 'Leads · Company portal' };

export default function Page() {
  return <PlatformLeadsPage />;
}
