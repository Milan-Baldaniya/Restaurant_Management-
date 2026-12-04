// Where the product lives on the web, where its public demos are, and how to reach the company.

import { DEMO_MENU_SLUG, DEMO_SLUG } from '@/lib/services/mock/demo-data';

/** The public demos of the home page: the ordering restaurant (Pro) and the menu-only one (Free), both seated at table 5. */
export const DEMO_ORDERING_HREF = `/r/${DEMO_SLUG}/menu?table=5`;
export const DEMO_MENU_ONLY_HREF = `/r/${DEMO_MENU_SLUG}?table=5`;
/** The link a printed table QR code carries for the demo restaurant (what the QR tent on the home page encodes). */
export const DEMO_QR_PATH = `/r/${DEMO_SLUG}?table=5`;

/**
 * The company's own contact details. They are the owner's to supply, so they stay `null` until given, and nothing that needs one
 * (the WhatsApp button, the call button) is drawn while it is missing. `whatsapp` is digits only with the country code (91...).
 */
export const CONTACT: { whatsapp: string | null; phone: string | null; email: string | null } = {
  whatsapp: null,
  phone: null,
  email: null,
};

export const whatsappHref = (message: string): string | null =>
  CONTACT.whatsapp ? `https://wa.me/${CONTACT.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(message)}` : null;
export const telHref = (): string | null => (CONTACT.phone ? `tel:${CONTACT.phone.replace(/[^\d+]/g, '')}` : null);

/**
 * The site's own address, without a trailing slash, for canonical links, the sitemap and share previews. Use it on the server
 * (metadata, robots, sitemap): `VERCEL_PROJECT_PRODUCTION_URL` is not exposed to the browser.
 */
export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const url = configured || (vercel ? `https://${vercel}` : 'http://localhost:3000');
  return url.replace(/\/+$/, '');
}
