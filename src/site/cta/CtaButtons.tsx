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
  /** The test id. The page's own pair keeps the default; the top bar's persistent pair needs its own (see CtaButtonsProps.testIdPrefix). */
  testId?: string;
}

/** "WhatsApp par poochiye": an <a href> to wa.me with the approved prefill, in a new tab. Renders nothing when there is no valid number. */
export function WhatsappButton({ number, size = 'large', testId = 'cta-whatsapp' }: WhatsappButtonProps) {
  const href = whatsappHref(whatsappPrefill(), number);
  if (!href) return null;
  return (
    <Jelly inline haptic="tap" className={styles.slot}>
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes(size, 'primary')} data-testid={testId}>
        {copy.whatsapp}
      </a>
    </Jelly>
  );
}

export interface CallbackButtonProps {
  size?: CtaSize;
  /** Filled orange or outlined. A call-back button that stands alone is the page's one call to action and is filled. */
  variant?: CtaVariant;
  /** The test id (see WhatsappButtonProps.testId). */
  testId?: string;
  /** Drawn only from 1280 px (the compact top-bar pair: below that the WhatsApp button stands alone). Set by <CtaButtons compact>. */
  wideOnly?: boolean;
}

/** "Call-back chahiye": opens the call-back dialog. */
export function CallbackButton({ size = 'large', variant = 'secondary', testId = 'cta-callback', wideOnly = false }: CallbackButtonProps) {
  const { openCallback } = useCta();
  return (
    <Jelly inline haptic="tap" className={[styles.slot, wideOnly ? styles.wideOnly : ''].filter(Boolean).join(' ')}>
      <button type="button" className={classes(size, variant)} data-testid={testId} onClick={(event) => openCallback(event.currentTarget)}>
        {copy.callback}
      </button>
    </Jelly>
  );
}

export interface CtaButtonsProps {
  /** Passed on to the WhatsApp button (see WhatsappButtonProps.number). */
  number?: string | null;
  size?: CtaSize;
  /**
   * The persistent pair of the top bar (design-system-site.md D4.35): below 1280 px only the primary button is drawn (WhatsApp, or the call-back
   * button when there is no number, by the same `whatsappHref` check), from 1280 px both; it never wraps or stacks and keeps its natural width. A
   * compact pair is not one of the page's in-page pairs: it does not carry `data-cta-pair`, which the shell watches to know when the hero's and the
   * closing pair are on screen. Use it with size="small".
   */
  compact?: boolean;
  /** The prefix of the two test ids (`<prefix>-whatsapp`, `<prefix>-callback`). Default `cta`, or `bar-cta` for a compact pair. */
  testIdPrefix?: string;
  className?: string;
}

/**
 * The pair: WhatsApp (filled) and call-back (outlined) in one row that wraps, and stacks full-width on a phone. While there is no WhatsApp
 * number the call-back button stands alone and takes the filled look, so the row is never a lone, faint outline.
 */
export function CtaButtons({ number, size = 'large', compact = false, testIdPrefix, className }: CtaButtonsProps) {
  const hasWhatsapp = whatsappHref(whatsappPrefill(), number) !== null;
  const prefix = testIdPrefix ?? (compact ? 'bar-cta' : 'cta');
  return (
    <div className={[styles.cta, compact ? styles.compact : '', className].filter(Boolean).join(' ')} data-cta-pair={compact ? undefined : ''}>
      <WhatsappButton number={number} size={size} testId={`${prefix}-whatsapp`} />
      <CallbackButton size={size} variant={hasWhatsapp ? 'secondary' : 'primary'} testId={`${prefix}-callback`} wideOnly={compact && hasWhatsapp} />
    </div>
  );
}
