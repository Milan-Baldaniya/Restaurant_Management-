import type { Metadata } from 'next';
import { ForgotPasswordPage } from '@/components/auth/ForgotPasswordPage';

export const metadata: Metadata = {
  title: 'Forgot password · Company portal',
  robots: { index: false },
};

export default function Page() {
  return <ForgotPasswordPage audience="company" />;
}
