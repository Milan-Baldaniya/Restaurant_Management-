'use client';

import { useLandingCopy } from '../copy';
import styles from '../landing.module.css';

/**
 * Scan, Explore, Enjoy, Run: the product's own tagline as the spine of the page. Four ruled rows, each with its step number in the
 * mono face of the kitchen ticket's clock.
 */
export function Story() {
  const c = useLandingCopy();
  return (
    <section id="how" aria-labelledby="how-title" className={`${styles.anchor} mx-auto w-full max-w-6xl px-4 py-12 m3-medium:px-6 m3-medium:py-16`}>
      <h2 id="how-title" className="m-0 mb-6 max-w-3xl text-m3-headline-medium m3-medium:text-m3-headline-large">
        {c.story.title}
      </h2>
      <ol className={`${styles.rows} m-0 grid list-none grid-cols-1 p-0 m3-large:grid-cols-4 m3-large:gap-x-8 m3-large:[&>li]:border-t-0`}>
        {c.story.chapters.map((chapter, i) => (
          <li key={chapter.id} data-testid={`story-${chapter.id}`} className="flex flex-col gap-2 py-5 m3-large:pt-0">
            <span aria-hidden="true" className="font-mono text-m3-title-medium tabular-nums text-primary">
              {String(i + 1).padStart(2, '0')}
            </span>
            <h3 className="m-0 text-m3-title-large">{chapter.title}</h3>
            <p className="m-0 text-m3-body-large text-on-surface-variant">{chapter.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
