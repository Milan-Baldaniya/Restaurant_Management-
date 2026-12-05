import type { Metadata } from 'next';
import { PlatformLogin } from '@/components/platform/PlatformLogin';

export const metadata: Metadata = { title: 'Sign in · Company portal' };

export default function Page() {
  return <PlatformLogin />;
}
