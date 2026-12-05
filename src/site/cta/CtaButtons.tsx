'use client';

import * as React from 'react';
import { whatsappPrefill } from '@/lib/leads';
import { whatsappHref } from '@/lib/site';
import { Jelly } from '@/site/motion/Jelly';
import { CTA_COPY as copy } from './copy';
import { useCta } from './CtaProvider';
import { useWhatsappNumber } from './preview';
import styles from './cta.module.css';

// The two ways to reach the company, as the page's main call-to-action buttons (the one place the site's jelly is wanted: D-15). The WhatsApp
// button is a plain link to wa.me with the approved message and is not drawn at all while the company has no number (never a broken link); the
// call-back button opens the dialog that <CtaProvider> owns. Brand orange is a FILL with dark ink on it, never a text colour (design-site.md).
// A page can preview a number that is not connected yet with `?wa=91XXXXXXXXXX` in its address (src/site/cta/preview.ts): every WhatsApp button
// below uses it when no explicit `number` prop is given.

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
  /**
   * Draws a chat glyph beside the label. The stylesheet shows it only in the top bar below 768 px, where it becomes the whole button (44 x 44) and
   * the label stays in the accessible name (visually hidden). Set by <CtaButtons compact>.
   */
  icon?: boolean;
}

/** A speech bubble with two lines of text: a plain 2 px stroke in the button's ink, no brand mark. */
function ChatGlyph() {
  return (
    <svg className={styles.glyph} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-7.5L7 20.5v-4H5A1.5 1.5 0 0 1 3.5 15V6A1.5 1.5 0 0 1 5 4.5zM8 9.5h8M8 12.5h5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** "WhatsApp par poochiye": an <a href> to wa.me with the approved prefill, in a new tab. Renders nothing when there is no valid number. */
export function WhatsappButton({ number, size = 'large', testId = 'cta-whatsapp', icon = false }: WhatsappButtonProps) {
  const href = whatsappHref(whatsappPrefill(), useWhatsappNumber(number));
  if (!href) return null;
  return (
    <Jelly inline haptic="tap" className={styles.slot}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={[classes(size, 'primary'), icon ? styles.iconBtn : ''].filter(Boolean).join(' ')}
        data-testid={testId}
      >
        {icon ? <ChatGlyph /> : null}
        {icon ? <span className={styles.label}>{copy.whatsapp}</span> : copy.whatsapp}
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
  /** Not drawn below 768 px (the compact top-bar pair when there is no WhatsApp number: the phone's bar keeps the Menu button, the sheet has this one). */
  phoneHidden?: boolean;
}

/** "Call-back chahiye": opens the call-back dialog. */
export function CallbackButton({ size = 'large', variant = 'secondary', testId = 'cta-callback', wideOnly = false, phoneHidden = false }: CallbackButtonProps) {
  const { openCallback } = useCta();
  return (
    <Jelly inline haptic="tap" className={[styles.slot, wideOnly ? styles.wideOnly : '', phoneHidden ? styles.phoneHidden : ''].filter(Boolean).join(' ')}>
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
  /**
   * Whether a non-compact pair counts as one of the page's in-page pairs (it then carries `data-cta-pair`, which the shell watches). Default true.
   * The mobile menu sheet draws a full pair that is not one of them: `tracked={false}`.
   */
  tracked?: boolean;
}

/**
 * The pair: WhatsApp (filled) and call-back (outlined) in one row that wraps, and stacks full-width on a phone. While there is no WhatsApp
 * number the call-back button stands alone and takes the filled look, so the row is never a lone, faint outline.
 */
export function CtaButtons({ number, size = 'large', compact = false, testIdPrefix, className, tracked = true }: CtaButtonsProps) {
  const resolved = useWhatsappNumber(number);
  const hasWhatsapp = whatsappHref(whatsappPrefill(), resolved) !== null;
  const prefix = testIdPrefix ?? (compact ? 'bar-cta' : 'cta');
  return (
    <div className={[styles.cta, compact ? styles.compact : '', className].filter(Boolean).join(' ')} data-cta-pair={compact || !tracked ? undefined : ''}>
      <WhatsappButton number={resolved} size={size} testId={`${prefix}-whatsapp`} icon={compact} />
      <CallbackButton
        size={size}
        variant={hasWhatsapp ? 'secondary' : 'primary'}
        testId={`${prefix}-callback`}
        wideOnly={compact && hasWhatsapp}
        phoneHidden={compact && !hasWhatsapp}
      />
    </div>
  );
}
