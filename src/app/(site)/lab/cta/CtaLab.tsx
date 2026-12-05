'use client';

import * as React from 'react';
import { CtaButtons } from '@/site/cta/CtaButtons';
import { CtaProvider } from '@/site/cta/CtaProvider';
import styles from './lab.module.css';

// DELETE BEFORE LAUNCH (with /lab/jelly). Shows the pair of buttons in a big and a small place, and opens the real dialog (the page's own
// <CtaProvider>). The lab never uses the company's number from the build: a WhatsApp number exists here only when the address carries one
// (?wa=919876543210), so this page behaves the same before and after the real numbers are connected.

// The address's own query, read without an effect: the server markup and the first client render both see "no query".
const noSubscription = () => () => undefined;
const readSearch = () => window.location.search;
const noSearch = () => '';

export default function CtaLab() {
  const search = React.useSyncExternalStore(noSubscription, readSearch, noSearch);
  const preview = new URLSearchParams(search).get('wa');

  return (
    <CtaProvider whatsappNumber={preview}>
      <div className={styles.lab}>
        <main id="main" className={styles.wrap}>
          <header className={styles.head}>
            <p className={styles.kicker}>Sirf test page, site ka hissa nahi</p>
            <h1 className={styles.title}>CTA lab</h1>
            <p className={styles.note}>Bina number ke WhatsApp button chhupa rehta hai; dekhne ke liye /lab/cta?wa=919876543210 kholiye.</p>
          </header>

          <section className={styles.section} aria-labelledby="h-large">
            <h2 id="h-large" className={styles.h2}>
              1. Bada (hero ya CTA section jaisa)
            </h2>
            <CtaButtons number={preview} />
          </section>

          <section className={styles.section} aria-labelledby="h-small">
            <h2 id="h-small" className={styles.h2}>
              2. Chhota (card ya footer jaisa)
            </h2>
            <div className={styles.narrow}>
              <CtaButtons number={preview} size="small" />
            </div>
          </section>
        </main>
      </div>
    </CtaProvider>
  );
}
