'use client';

import { useLandingCopy } from '../copy';
import styles from '../landing.module.css';

/** Real questions with plain answers, as native disclosure elements: they open without any script and work with a screen reader. */
export function Faq() {
  const c = useLandingCopy();
  return (
    <section id="faq" aria-labelledby="faq-title" className={`${styles.anchor} bg-surface-container-low`}>
      <div className="mx-auto w-full max-w-6xl px-4 py-12 m3-medium:px-6 m3-medium:py-16">
        <h2 id="faq-title" className="m-0 mb-6 max-w-3xl text-m3-headline-medium m3-medium:text-m3-headline-large">
          {c.faq.title}
        </h2>
        <div className={`${styles.faq} ${styles.rows} max-w-3xl`}>
          {c.faq.items.map((item, i) => (
            <details key={item.q} data-testid={`faq-${i + 1}`} className="border-t border-outline-variant first:border-t-0">
              <summary className="flex min-h-14 items-center gap-4 py-3 text-m3-title-medium text-on-surface">{item.q}</summary>
              <p className="m-0 pb-4 pe-8 text-m3-body-large text-on-surface-variant">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
