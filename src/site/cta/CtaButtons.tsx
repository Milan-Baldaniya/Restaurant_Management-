'use client';

import * as React from 'react';
import { whatsappPrefill } from '@/lib/leads';
import { whatsappHref } from '@/lib/site';
import { Jelly } from '@/site/motion/Jelly';
import { CTA_COPY as copy } from './copy';
import { useCta } from './CtaProvider';
import styles from './cta.module.css';

// The two ways to reach the company, as the page's main call-to-action buttons (the one place the site's jelly is wanted: D-15). The WhatsApp
// button is a plain link to wa.me with the approved message and is not drawn at all while the company has no number (never a broken link); the
// call-back button opens the dialog that <CtaProvider> owns. Brand orange is a FILL with dark ink on it, never a text colour (design-site.md).

export type CtaSize = 'large' | 'small';
export type CtaVariant = 'primary' | 'secondary';

const classes = (size: CtaSize, variant: CtaVariant) => [styles.btn, variant === 'primary' ? styles.primary : styles.secondary, size === 'small' ? styles.small : ''].filter(Boolean).join(' ');

export interface WhatsappButtonProps {
  /**
   * The number to open instead of the company's, for a page that previews one the build does not have yet (the hidden lab). `null` draws
   * nothing. Left out, the company's number is used (CONTACT in @/lib/site).
   */
  number?: string | null;
  size?: CtaSize;
}

/** "WhatsApp par poochiye": an <a href> to wa.me with the approved prefill, in a new tab. Renders nothing when there is no valid number. */
export function WhatsappButton({ number, size = 'large' }: WhatsappButtonProps) {
  const href = whatsappHref(whatsappPrefill(), number);
  if (!href) return null;
  return (
    <Jelly inline haptic="tap" className={styles.slot}>
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes(size, 'primary')} data-testid="cta-whatsapp">
        {copy.whatsapp}
      </a>
    </Jelly>
  );
}

export interface CallbackButtonProps {
  size?: CtaSize;
  /** Filled orange or outlined. A call-back button that stands alone is the page's one call to action and is filled. */
  variant?: CtaVariant;
}

/** "Call-back chahiye": opens the call-back dialog. */
export function CallbackButton({ size = 'large', variant = 'secondary' }: CallbackButtonProps) {
  const { openCallback } = useCta();
  return (
    <Jelly inline haptic="tap" className={styles.slot}>
      <button type="button" className={classes(size, variant)} data-testid="cta-callback" onClick={(event) => openCallback(event.currentTarget)}>
        {copy.callback}
      </button>
    </Jelly>
  );
}

export interface CtaButtonsProps {
  /** Passed on to the WhatsApp button (see WhatsappButtonProps.number). */
  number?: string | null;
  size?: CtaSize;
  className?: string;
}

/**
 * The pair: WhatsApp (filled) and call-back (outlined) in one row that wraps, and stacks full-width on a phone. While there is no WhatsApp
 * number the call-back button stands alone and takes the filled look, so the row is never a lone, faint outline.
 */
export function CtaButtons({ number, size = 'large', className }: CtaButtonsProps) {
  const hasWhatsapp = whatsappHref(whatsappPrefill(), number) !== null;
  return (
    <div className={[styles.cta, className].filter(Boolean).join(' ')}>
      <WhatsappButton number={number} size={size} />
      <CallbackButton size={size} variant={hasWhatsapp ? 'secondary' : 'primary'} />
    </div>
  );
}
