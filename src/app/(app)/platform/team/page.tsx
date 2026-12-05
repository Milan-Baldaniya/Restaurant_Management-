import type { Metadata } from 'next';
import { PlatformTeamPage } from '@/components/platform/PlatformTeamPage';

export const metadata: Metadata = { title: 'Team · Company portal' };

export default function Page() {
  return <PlatformTeamPage />;
}
