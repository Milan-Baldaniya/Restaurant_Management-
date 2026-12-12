// Shared section links used by the public footer. The Version 1 shell itself uses the order tracker,
// so this data is not rendered as a top navigation or mobile menu.

export interface NavLink {
  id: 'features' | 'screens' | 'scan' | 'plans' | 'faq';
  label: string;
  href: `#${string}`;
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
  menu: 'Menu',
} as const;
