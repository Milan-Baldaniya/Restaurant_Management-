import type { Metadata } from 'next';
import { MenuPage } from '@/components/guest/MenuPage';
import { guestMetadata, renderGuestMenu } from '@/lib/guest/render';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return guestMetadata({ slug: (await params).slug, route: 'menu', searchParams: await searchParams });
}

// /r/<slug>/menu: drawn by the server when the server-drawn menu is on (the table is then read from the browser's session storage after the page is up); otherwise the page
// is the client's, which finds the restaurant in session storage (or goes back through the entry page) and loads the menu itself.
export default async function Page({ params, searchParams }: Props) {
  const drawn = await renderGuestMenu({ slug: (await params).slug, route: 'menu', searchParams: await searchParams });
  return drawn ?? <MenuPage />;
}
