'use client';

import * as React from 'react';
import { FOCUS_RING } from './layout';

/** The page's own pill button (retry, clear filters): the menu's deep colour with its on-deep text, 44 px high. The standard M3 buttons would bring their own surface colours onto the cream. */
export function MenuButton({ className = '', type = 'button', ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={`md-state-layer inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border-0 bg-[var(--menu-deep)] bg-[image:var(--menu-pattern)] px-6 text-m3-label-large text-[color:var(--menu-on-deep)] ${FOCUS_RING} ${className}`}
      {...rest}
    />
  );
}
