'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { EntIcon } from '@/design-system/ent';

export interface NavItem {
  key: string;
  label: string;
  icon: string;
  href: string;
  active: boolean;
}

const EXPANDED_WIDTH = 256;
const COLLAPSED_WIDTH = 80;
/** Width animates with the system's motion tokens, so it follows the reduced-motion setting like everything else. */
const WIDTH_MOTION = 'width var(--md-sys-motion-duration-medium2) var(--md-sys-motion-easing-emphasized)';

function BrandMark({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  const initial = Array.from(name.trim())[0]?.toLocaleUpperCase() ?? '';
  return logoUrl ? (
    <Image src={logoUrl} alt="" width={40} height={40} unoptimized className="h-10 w-10 shrink-0 rounded-m3-md object-cover" />
  ) : (
    <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-m3-md bg-primary text-m3-title-medium font-medium text-on-primary">
      {initial}
    </span>
  );
}

function Placeholder({ expanded }: { expanded: boolean }) {
  return (
    <li aria-hidden="true" className={`flex animate-pulse items-center gap-3 ${expanded ? 'h-14 px-4' : 'h-16 flex-col justify-center'}`}>
      <span className={`block rounded-m3-full bg-surface-container-highest ${expanded ? 'h-6 w-6' : 'h-8 w-14'}`} />
      {expanded ? <span className="block h-3 flex-1 rounded-m3-full bg-surface-container-highest" /> : null}
    </li>
  );
}

/**
 * The back office's sidebar, built from the restaurant's modules. Expanded it is a 256px drawer (an icon and a name per section);
 * collapsed it is an 80px rail (the icon with a short name under it, the full name on hover and focus). Every section is a real link, the
 * current one is marked with aria-current, and a list taller than the window scrolls on its own, so the brand stays at the top.
 * Below 1200px an expanded sidebar floats over the page (the caller adds the scrim) instead of squeezing it.
 */
export function AdminNav({
  items,
  expanded,
  floating,
  brandName,
  logoUrl,
  label,
  id,
  loading,
  onNavigate,
}: {
  items: NavItem[];
  expanded: boolean;
  /** Expanded over the page rather than beside it. */
  floating: boolean;
  brandName: string;
  logoUrl: string | null;
  label: string;
  id: string;
  /** Show placeholders until the restaurant's modules are known. */
  loading: boolean;
  onNavigate: () => void;
}) {
  const width = expanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH;
  return (
    <nav
      id={id}
      aria-label={label}
      data-testid="admin-nav"
      data-expanded={expanded}
      className={`flex h-full shrink-0 flex-col overflow-hidden bg-surface-container-low ${floating ? 'absolute inset-y-0 left-0 z-drawer-modal shadow-m3-3' : ''}`}
      style={{ width, transition: WIDTH_MOTION }}
    >
      <div className={`flex h-16 shrink-0 items-center gap-3 ${expanded ? 'px-5' : 'justify-center'}`} data-testid="restaurant-brand">
        <BrandMark name={brandName} logoUrl={logoUrl} />
        {expanded ? <span className="min-w-0 truncate text-m3-title-medium font-medium text-on-surface">{brandName}</span> : <span className="sr-only">{brandName}</span>}
      </div>

      <ul className={`no-scrollbar m-0 flex min-h-0 flex-1 list-none flex-col gap-1 overflow-y-auto overflow-x-hidden p-0 pb-4 pt-2 ${expanded ? 'px-3' : 'px-1'}`}>
        {loading
          ? [0, 1, 2, 3].map((n) => <Placeholder key={n} expanded={expanded} />)
          : items.map((item) => (
              <li key={item.key}>
                {expanded ? (
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={item.active ? 'page' : undefined}
                    data-testid={`nav-${item.key}`}
                    className={`md-state-layer flex h-14 items-center gap-3 rounded-m3-full px-4 no-underline hover:no-underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary ${
                      item.active ? 'bg-secondary-container text-on-secondary-container hover:text-on-secondary-container' : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <EntIcon name={item.icon} size={24} fill={item.active ? 1 : 0} className="shrink-0" />
                    <span className="min-w-0 truncate whitespace-nowrap text-m3-label-large">{item.label}</span>
                  </Link>
                ) : (
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={item.active ? 'page' : undefined}
                    title={item.label}
                    data-testid={`nav-${item.key}`}
                    className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-m3-lg py-1 no-underline hover:no-underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary ${
                      item.active ? 'text-on-secondary-container hover:text-on-secondary-container' : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <span className={`md-state-layer grid h-8 w-14 place-items-center rounded-m3-full ${item.active ? 'bg-secondary-container' : ''}`}>
                      <EntIcon name={item.icon} size={24} fill={item.active ? 1 : 0} />
                    </span>
                    <span className="line-clamp-2 w-full break-words px-0.5 text-center text-m3-label-medium leading-tight">{item.label}</span>
                  </Link>
                )}
              </li>
            ))}
      </ul>
    </nav>
  );
}

/** The space the sidebar takes in the page: its own width beside the content, or just the rail when the sidebar floats over it. */
export function navSlotWidth(expanded: boolean, floating: boolean): number {
  return floating ? COLLAPSED_WIDTH : expanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH;
}
