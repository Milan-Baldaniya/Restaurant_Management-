import { notFound } from 'next/navigation';

// Every address that no route answers lands here and gets the product's not-found page (`(app)/not-found.tsx`) with a 404 status.
// The product and the public site have separate root layouts, so there is no root `not-found` for Next to fall back to, and
// `experimental.globalNotFound` is still experimental in Next 15.5. The required catch-all never matches "/", which is the site's.
export default function UnknownAddress() {
  return notFound();
}
