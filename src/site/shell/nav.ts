// The top navigation's words and its five anchors. Nothing in src/site/shell/ spells a word of its own for the nav: they are here. The five link
// labels come from the owner's brief for the nav (2026-12-06); "Menu" is the phone's button; both wait for the owner's nod (listed in the progress log).
// The close button of the sheet reuses the CTA dialog's `close` line (src/site/cta/copy.ts) and the sheet's caption is the approved AI line.

export interface NavLink {
  /** The test id suffix (`nav-link-<id>`) and the key. */
  id: 'features' | 'screens' | 'scan' | 'plans' | 'faq';
  label: string;
  /** The hash the link goes to: the id the section builder puts on its wrapper. */
  href: `#${string}`;
  /** The ids of the elements that make this link current while one of them crosses the reading line (S4 is five chapter wrappers, one link). */
  targets: readonly string[];
}

export const NAV_LINKS: readonly NavLink[] = [
  { id: 'features', label: 'Features', href: '#features', targets: ['features'] },
  { id: 'screens', label: 'Screens', href: '#screens', targets: ['screens'] },
  { id: 'scan', label: 'Kaise kaam karta hai', href: '#scan', targets: ['scan', 'order', 'kitchen', 'serve', 'bill'] },
  { id: 'plans', label: 'Plans', href: '#plans', targets: ['plans'] },
  { id: 'faq', label: 'FAQ', href: '#faq', targets: ['faq'] },
];

export const NAV_COPY = {
  /** The nav landmark's name, the phone button's label and the sheet's name. */
  menu: 'Menu',
} as const;
