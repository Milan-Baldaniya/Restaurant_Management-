import type { Metadata } from 'next';
import { SetPasswordPage } from '@/components/auth/SetPasswordPage';

export const metadata: Metadata = {
  title: 'Choose your password · Company portal',
  robots: { index: false },
};

export default function Page() {
  return <SetPasswordPage audience="company" />;
}
