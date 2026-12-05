// Where the product lives on the web and how to reach the company.

/**
 * An Indian mobile as its 10 digits (the first one 6-9), from any usual way of writing it: +91, 91, a leading 0, spaces, dashes, brackets.
 * Only Indian mobiles are accepted: the company's numbers are Indian, and a typo (a digit too many or too few) must turn into "no button",
 * never into a link that opens the wrong chat.
 */
function indianMobile(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!/^[+\d\s().-]+$/.test(trimmed)) return null;
  const match = /^(?:91|0)?([6-9]\d{9})$/.exec(trimmed.replace(/\D/g, ''));
  return match ? match[1] : null;
}

/** A WhatsApp number as digits with the country code (91XXXXXXXXXX), the form wa.me wants, or null. */
export function parseWhatsapp(input: unknown): string | null {
  const mobile = indianMobile(input);
  return mobile ? `91${mobile}` : null;
}

/** A number to dial, as +91XXXXXXXXXX, or null. */
export function parsePhone(input: unknown): string | null {
  const mobile = indianMobile(input);
  return mobile ? `+91${mobile}` : null;
}

function parseEmail(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const value = input.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 200 ? value : null;
}

/**
 * The company's own contact details. They come from the build's environment (Vercel project settings: NEXT_PUBLIC_CONTACT_WHATSAPP,
 * NEXT_PUBLIC_CONTACT_PHONE, NEXT_PUBLIC_CONTACT_EMAIL), so connecting the real numbers is a setting plus a redeploy, never a code change.
 * While one is missing it stays `null` and nothing that needs it (the WhatsApp button, a call link) is drawn: never a broken link.
 * The names must be written out in full here: Next replaces `process.env.NEXT_PUBLIC_...` literally, at build time.
 */
export const CONTACT: { whatsapp: string | null; phone: string | null; email: string | null } = {
  whatsapp: parseWhatsapp(process.env.NEXT_PUBLIC_CONTACT_WHATSAPP),
  phone: parsePhone(process.env.NEXT_PUBLIC_CONTACT_PHONE),
  email: parseEmail(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
};

/**
 * `https://wa.me/<number>?text=<message>`, or null when there is no number. `number` defaults to the company's; a page that previews a
 * number the build does not have yet (the hidden lab) hands its own, and it goes through the same check.
 */
export const whatsappHref = (message: string, number: string | null = CONTACT.whatsapp): string | null => {
  const digits = parseWhatsapp(number);
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
};

export const telHref = (number: string | null = CONTACT.phone): string | null => {
  const phone = parsePhone(number);
  return phone ? `tel:${phone}` : null;
};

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
