import * as React from 'react';
import styles from './KitchenTicket.module.css';

/**
 * The product's signature object: a paper slip with a torn bottom edge, a toned header and a dashed perforation.
 * Everything that is a "ticket" in the app (kitchen orders now; the receipt and the not-found page too) shares this
 * shell, so the signature stays one detail used consistently rather than a look re-drawn per screen.
 */
export function TicketShell({
  label,
  testId,
  tone,
  header,
  children,
  className = '',
  ...data
}: {
  /** Accessible name for the whole slip. */
  label: string;
  testId: string;
  /** Header surface and text roles, e.g. "bg-warning-container text-on-warning-container". */
  tone: string;
  header: React.ReactNode;
  children: React.ReactNode;
  className?: string;
} & Record<`data-${string}`, string | undefined>) {
  return (
    <div className={`${styles.wrap} ${className}`}>
      <article
        className={`${styles.ticket} overflow-hidden rounded-t-m3-sm bg-surface-container-lowest text-on-surface`}
        aria-label={label}
        data-testid={testId}
        {...data}
      >
        <header className={`${tone} flex items-start justify-between gap-4 px-4 py-3`}>{header}</header>
        {children}
      </article>
    </div>
  );
}

/** A section below a dashed tear line, for notes and instructions. */
export function TicketTear({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`${styles.perforation} px-4 py-3 ${className}`}>{children}</div>;
}
