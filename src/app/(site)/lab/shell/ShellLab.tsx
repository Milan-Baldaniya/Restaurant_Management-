'use client';

import * as React from 'react';
import { COPY } from '@/site/copy/hinglish';
import { CtaButtons } from '@/site/cta/CtaButtons';
import { CHAPTERS } from '@/site/shell/chapters';
import { HalkaSwitch } from '@/site/shell/HalkaSwitch';
import { SiteShell } from '@/site/shell/SiteShell';
import { TrackerSection } from '@/site/shell/TrackerSection';
import styles from './lab.module.css';

// DELETE BEFORE LAUNCH (with the other labs). Stand-in sections with the attributes the shell looks for (see the top of src/site/shell/SiteShell.tsx):
// the hero's CTA pair, the S4 heading with data-tracker-start, five <TrackerSection>s, S5, and S6 as #cta with the closing pair. All words are the
// approved copy. The WhatsApp number is never the company's here: it exists only when the address carries one (?wa=919876543210), so the page
// behaves the same before and after the real numbers are connected (the same rule as /lab/cta).

// The address's own query, read without an effect: the server markup and the first client render both see "no query".
const noSubscription = () => () => undefined;
const readSearch = () => window.location.search;
const noSearch = () => '';

export default function ShellLab() {
  const search = React.useSyncExternalStore(noSubscription, readSearch, noSearch);
  const preview = new URLSearchParams(search).get('wa');

  return (
    <SiteShell halka="none" whatsappNumber={preview}>
      <main id="main">
        <section className={styles.hero}>
          <p className={`t-small ${styles.note}`}>Sirf test page, site ka hissa nahi</p>
          <h1 className="t-display">{COPY.hero.headline}</h1>
          <p className="t-lead">{COPY.hero.line}</p>
          <CtaButtons number={preview} />
          <HalkaSwitch />
        </section>

        <section className={styles.problems} aria-labelledby="lab-problems">
          <h2 id="lab-problems" className="t-headline">
            {COPY.problems.headline}
          </h2>
          {COPY.problems.cards.map((card) => (
            <div key={card.title}>
              <h3 className="t-title">{card.title}</h3>
              {card.scenes.map((scene) => (
                <p key={scene} className="t-body">
                  {scene}
                </p>
              ))}
            </div>
          ))}
        </section>

        <section className={styles.solution} aria-labelledby="lab-solution">
          <h2 id="lab-solution" className="t-headline">
            {COPY.solution.headline.join(' ')}
          </h2>
          {COPY.solution.rows.map((row) => (
            <p key={row.before} className="t-lead">
              {row.after}
            </p>
          ))}
        </section>

        <section aria-labelledby="lab-how">
          <h2 id="lab-how" className={`t-headline ${styles.how}`} data-tracker-start>
            {COPY.how.lead}
          </h2>
          {CHAPTERS.map((step) => (
            <TrackerSection key={step.key} id={step.key} className={styles.chapter}>
              <h3 className="t-chapter">{step.label}.</h3>
              <p className="t-lead">{step.line}</p>
            </TrackerSection>
          ))}
        </section>

        <div className={styles.plans}>
          {COPY.plans.facts.map((fact) => (
            <p key={fact} className="t-body">
              {fact}
            </p>
          ))}
        </div>

        <section id="cta" tabIndex={-1} className={styles.closing} aria-labelledby="lab-cta">
          <h2 id="lab-cta" className="t-headline">
            {COPY.cta.headline}
          </h2>
          <CtaButtons number={preview} />
        </section>
      </main>
    </SiteShell>
  );
}
