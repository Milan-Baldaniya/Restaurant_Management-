import type { Metadata } from 'next';
import { SetPasswordPage } from '@/components/auth/SetPasswordPage';

export const metadata: Metadata = {
  title: 'Choose your password · Restaurant Management',
  robots: { index: false },
};

export default function Page() {
  return <SetPasswordPage />;
}
