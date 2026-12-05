import type { CSSProperties, ReactNode } from 'react';
import { whatsappPrefill } from '@/lib/leads';
import { whatsappHref } from '@/lib/site';
import { CtaButtons } from '@/site/cta/CtaButtons';
import { Jelly } from '@/site/motion/Jelly';
import { Words, wordMotion } from './Words';
import layout from './layout.module.css';
import styles from './proof.module.css';

// S5b, "hum hi bana ke denge" (the owner's ruling D-26, written the way he said it): the company builds the restaurant's QR menu from a photo of its menu, in 1 to 3 working
// days. A calm block between the plans and the closing call: the heading and a lead, three numbered step cards joined by a hairline connector that draws itself as the
// section scrolls in (a CSS scroll-driven animation; where the browser cannot do it, in Halka mode and under reduced motion the connector is simply drawn), the owner's
// commitment on a marker of brand orange (a FILL with ink on it, never orange text), and the real <CtaButtons> large (the WhatsApp button exists only with a number).
//
// The commitment is the owner's alone: no "free", no price, no promise beyond "1 se 3 working days". The cards arrive with <Jelly arrive>: they are below the fold, so the
// arrival does not flash (it is only for shapes that start off screen). The numerals are real text in Onest 600 with tabular figures and the steps are an <ol>, so the
// order is read aloud as well as seen. The icons are decorative, 2 px ink, drawn here.
//
// New words (NEW: need the owner's nod; the commitment line and the heading are the parent's; the lead carries the owner's own words "hum hi bana ke denge"):
// the h2, the lead, the three steps (step 1 names WhatsApp only while the WhatsApp button is drawn, as the FAQ does) and the commitment.
// Words are camelCase or capitalised on purpose: `npm run icons:check` reads every quoted lowercase word as a possible Material icon name.

const PROOF_COPY = {
  title: 'Menu aapka, banane ka kaam hamara',
  lead: 'Aap menu ki photo bhejiye, hum hi bana ke denge.',
  stepSendWithWhatsapp: 'Menu ki photo WhatsApp par bhejiye',
  stepSend: 'Menu ki photo bhejiye',
  stepBuild: 'Hum aapka QR menu taiyaar karte hain',
  stepPlace: 'QR table par lagaiye',
  promise: 'Taiyaar hone mein 1 se 3 working days.',
} as const;

/** A 24 px grid icon drawn at 32 px (stroke 1.5 there is 2 px on screen), ink, round caps and joins, decorative. */
function StepIcon({ children }: { children: ReactNode }) {
  return (
    <svg className={styles.icon} width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

const ICONS: readonly ReactNode[] = [
  // a phone with a photo on its screen
  <StepIcon key="sendPhoto">
    <path d="M8 2.5h8a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2z" />
    <path d="M9 8h6v5H9z" />
    <path d="m9 13 2-2 1.5 1.5L14 11l1 2" />
    <path d="M11 18h2" />
  </StepIcon>,
  // a menu card with a QR on it
  <StepIcon key="qrMenu">
    <path d="M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
    <path d="M7.5 7h3v3h-3zM13.5 7h3v3h-3zM7.5 13h3v3h-3z" />
    <path d="M13.5 13.5h.01M16.5 13.5h.01M13.5 16.5h.01M16.5 16.5h.01" />
  </StepIcon>,
  // a table with a tent card on it
  <StepIcon key="tableTent">
    <path d="M3 20h18" />
    <path d="M7 20 12 5l5 15" />
    <path d="M10.5 14.5h3v3h-3z" />
  </StepIcon>,
];

export function Proof() {
  // Without a company number the WhatsApp button is not drawn (never a broken link), so the first step does not name it either.
  const hasWhatsapp = whatsappHref(whatsappPrefill()) !== null;
  const steps = [hasWhatsapp ? PROOF_COPY.stepSendWithWhatsapp : PROOF_COPY.stepSend, PROOF_COPY.stepBuild, PROOF_COPY.stepPlace];

  return (
    <section id="proof" className={styles.proof} aria-labelledby="proof-title" data-testid="proof">
      <div className={`${layout.wrap} ${styles.grid}`}>
        <header className={`${layout.head} ${styles.head}`}>
          <h2 id="proof-title" className={`t-headline ${wordMotion.scroll} ${styles.title}`}>
            <Words text={PROOF_COPY.title} />
          </h2>
          <p className={`t-lead ${styles.lead}`}>{PROOF_COPY.lead}</p>
        </header>

        <ol className={styles.steps} role="list">
          {steps.map((text, index) => (
            <li key={index} className={styles.step} data-testid="proof-step" data-step={index + 1} style={{ '--n': index } as CSSProperties}>
              <span className={styles.node}>{index + 1}</span>
              <Jelly arrive={index} className={styles.slot}>
                <div className={styles.card}>
                  {ICONS[index]}
                  <p className={`t-lead ${styles.text}`}>{text}</p>
                </div>
              </Jelly>
            </li>
          ))}
        </ol>

        <div className={styles.promise}>
          <p className={`t-title ${styles.promiseLine}`}>
            <mark className={styles.mark}>{PROOF_COPY.promise}</mark>
          </p>
          <CtaButtons size="large" testIdPrefix="proof-cta" />
        </div>
      </div>
    </section>
  );
}
