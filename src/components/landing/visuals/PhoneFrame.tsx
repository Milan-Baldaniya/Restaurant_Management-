import * as React from 'react';
import styles from '../landing.module.css';

/**
 * A phone, drawn in CSS: a bezel in the inverse surface colour (a neutral that is dark in light mode and light in dark mode, so it
 * is never a hard-coded black) around a screen that is the page's own `surface`. A generic shape, not any maker's. Everything
 * inside is ordinary, flat page content: only the frame turns, so the words stay sharp.
 */
export function PhoneFrame({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} data-testid="phone-frame" className={styles.phone}>
      <span aria-hidden="true" className={styles.speaker} />
      <div className={styles.screen}>{children}</div>
    </div>
  );
}
