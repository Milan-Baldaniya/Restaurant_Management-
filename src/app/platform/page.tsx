import type { Metadata } from 'next';
import { PlatformDashboard } from '@/components/platform/PlatformDashboard';

export const metadata: Metadata = { title: 'Dashboard · Company portal' };

export default function Page() {
  return <PlatformDashboard />;
}
