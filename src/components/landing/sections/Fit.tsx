'use client';

import { useLandingCopy } from '../copy';
import styles from '../landing.module.css';

/** Who it suits, and, said plainly, who it does not (a kitchen with no tables). */
export function Fit() {
  const c = useLandingCopy();
  return (
    <section aria-labelledby="fit-title" className="mx-auto w-full max-w-6xl px-4 py-12 m3-medium:px-6 m3-medium:py-16">
      <h2 id="fit-title" className="m-0 mb-6 max-w-3xl text-m3-headline-medium m3-medium:text-m3-headline-large">
        {c.fit.title}
      </h2>
      <ul className={`${styles.rows} m-0 list-none p-0`}>
        {c.fit.segments.map((segment) => (
          <li key={segment.id} data-testid={`fit-${segment.id}`} className="grid gap-1 py-5 m3-medium:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] m3-medium:items-baseline m3-medium:gap-8">
            <h3 className="m-0 text-m3-title-large">{segment.name}</h3>
            <p className="m-0 max-w-2xl text-m3-body-large text-on-surface-variant">{segment.text}</p>
            <p className={`m-0 text-m3-label-large ${segment.fits ? 'text-primary' : 'text-on-surface-variant'}`}>{segment.fits ? c.fit.yes : c.fit.no}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
