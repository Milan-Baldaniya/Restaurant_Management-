import type { Metadata } from 'next';
import { SetPasswordPage } from '@/components/auth/SetPasswordPage';

export const metadata: Metadata = {
  title: 'Choose your password · Restonu',
  robots: { index: false },
};

export default function Page() {
  return <SetPasswordPage />;
}
