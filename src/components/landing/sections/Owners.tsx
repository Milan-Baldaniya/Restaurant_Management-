'use client';

import { useLandingCopy } from '../copy';
import styles from '../landing.module.css';

/** What the person who runs the place gets: three things, as ruled rows of different weight (a statement, not equal cards). */
export function Owners() {
  const c = useLandingCopy();
  return (
    <section id="owners" aria-labelledby="owners-title" className={`${styles.anchor} bg-surface-container-low`}>
      <div className="mx-auto w-full max-w-6xl px-4 py-12 m3-medium:px-6 m3-medium:py-16">
        <h2 id="owners-title" className="m-0 mb-6 max-w-3xl text-m3-headline-medium m3-medium:text-m3-headline-large">
          {c.owners.title}
        </h2>
        <ul className={`${styles.rows} m-0 list-none p-0`}>
          {c.owners.items.map((item) => (
            <li key={item.id} data-testid={`owners-${item.id}`} className="grid gap-1 py-5 m3-medium:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] m3-medium:gap-8">
              <h3 className="m-0 text-m3-title-large">{item.title}</h3>
              <p className="m-0 max-w-2xl text-m3-body-large text-on-surface-variant">{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
