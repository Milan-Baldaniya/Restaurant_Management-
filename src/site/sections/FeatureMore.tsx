import type { CSSProperties } from 'react';
import { Chip } from './Chip';
import { MORE_COPY, MORE_GROUPS } from './featuresCopy';
import styles from './featureMore.module.css';

// The "Aur kya kya milta hai" panel under the Features bento: a native <details> with a <summary> (keyboard and screen-reader support, an expanded state and the
// Enter / Space toggle come from the browser; it works with no script and the chips are in the first HTML), holding the OTHER things the product really does as
// small chips in four groups. Every chip was checked against the product's code (the list and its sources are in featuresCopy.ts), and the count in the summary is
// the number of chips, counted by the code. Each group carries the Free / Pro chip of the plan it belongs to, so the section's lead ("Har card par Free ya Pro
// likha hai") stays true for the panel too.
//
// Opening it makes the chips rise in one after another, 40 ms apart (CSS only: the chips of a closed <details> are not rendered, so the animation starts at the
// opening). Halka mode and reduced motion: they appear at once. A SERVER component.

export function FeatureMore() {
  let order = 0;
  return (
    <details className={`${styles.more} rise`} data-testid="features-more">
      <summary className={styles.summary} data-testid="features-more-summary">
        <h3 className={`t-title ${styles.title}`}>{MORE_COPY.title}</h3>
        <span className={`t-chip ${styles.count}`}>{MORE_COPY.count}</span>
        <span className={styles.toggle} aria-hidden="true">
          <span className={styles.bar} />
          <span className={`${styles.bar} ${styles.barTall}`} />
        </span>
      </summary>

      <div className={styles.groups}>
        {MORE_GROUPS.map((group, groupIndex) => {
          const headingId = `features-more-${groupIndex}`;
          return (
            <section key={group.title} className={styles.group} aria-labelledby={headingId} data-testid="features-more-group" data-plan={group.plan}>
              <header className={styles.groupHead}>
                <h4 id={headingId} className={styles.groupTitle}>
                  {group.title}
                </h4>
                <Chip plan={group.plan} />
              </header>
              <ul className={styles.chips}>
                {group.chips.map((text) => (
                  <li key={text} className={`t-small ${styles.pill}`} style={{ '--i': order++ } as CSSProperties} data-testid="features-more-chip">
                    {text}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </details>
  );
}
