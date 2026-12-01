import type { Metadata } from 'next';
import { NotFoundPage } from '@/components/not-found/NotFoundPage';

export const metadata: Metadata = {
  title: 'Page not found · Restaurant Management',
};

// Next renders this for every unknown URL and for `notFound()` / a redirect to /not-found (an invalid restaurant slug or
// an expired table QR code), with a 404 status.
export default function NotFound() {
  return <NotFoundPage />;
}
