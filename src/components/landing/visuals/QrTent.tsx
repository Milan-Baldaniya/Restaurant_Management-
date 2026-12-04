import * as React from 'react';
import styles from '../landing.module.css';

/**
 * The card that stands on a table: a real, scannable QR code (drawn on the server and passed in), the table's number in the mono face
 * of the kitchen ticket, and one line telling a guest what to do. It is the first object of the story: scanning it is how an order
 * starts.
 */
export function QrTent({ qr, table, hint }: { qr: React.ReactNode; table: string; hint: string }) {
  return (
    <div className={styles.tent} data-testid="qr-tent">
      <div className="w-24 shrink-0">{qr}</div>
      <p className="m-0 font-mono text-m3-title-medium tabular-nums">{table}</p>
      <p className="m-0 text-m3-label-large">{hint}</p>
    </div>
  );
}
