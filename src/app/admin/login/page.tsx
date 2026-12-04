import type { Metadata } from 'next';
import { SignInPage } from '@/components/auth/SignInPage';

export const metadata: Metadata = {
  title: 'Staff sign in · Restonu',
};

export default function Page() {
  return <SignInPage />;
}
