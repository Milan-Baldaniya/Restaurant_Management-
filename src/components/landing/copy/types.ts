// The words of the home page. They live here and not in the app-wide messages because those are loaded by every screen of the
// product (a guest scanning a QR code should not download the sales page), and this page is read by one audience in one place.
// Entries, the demo note and the kitchen ticket caption keep their reviewed wording in the app messages (`hub.*`).

export interface PlanCopy {
  name: string;
  tagline: string;
  items: string[];
}

export interface LandingCopy {
  meta: { title: string; description: string };
  nav: { label: string; how: string; owners: string; plans: string; faq: string; demo: string };
  hero: {
    eyebrow: string;
    title: string;
    /** A short Hinglish line (Hindi in Roman letters), English file only; `null` elsewhere. */
    punchline: string | null;
    lead: string;
    primary: string;
    secondary: string;
    qrNote: string;
    /** Accessible name of the demo phone, the hint on the QR tent, the carousel buttons and the vibration switch. */
    phone: string;
    tentHint: string;
    prev: string;
    next: string;
    haptics: string;
  };
  story: { title: string; chapters: { id: 'scan' | 'explore' | 'enjoy' | 'run'; title: string; text: string }[] };
  owners: { title: string; items: { id: 'type-once' | 'colour' | 'qr'; title: string; text: string }[] };
  fit: { title: string; yes: string; no: string; segments: { id: string; name: string; text: string; fits: boolean }[] };
  plans: { title: string; free: PlanCopy; pro: PlanCopy };
  live: { title: string; lead: string; qrCaption: string; signInNote: string };
  faq: { title: string; items: { q: string; a: string }[] };
  footer: { tagline: string };
}
