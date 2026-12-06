import type { ReactNode } from 'react';
import { whatsappPrefill } from '@/lib/leads';
import { whatsappHref } from '@/lib/site';
import { CtaButtons } from '@/site/cta/CtaButtons';
import { Guide } from '@/site/guide/Guide';
import { PROOF_COPY } from './proofCopy';
import { ProofSlip } from './ProofSlip';
import { Words, wordMotion } from './Words';
import layout from './layout.module.css';
import styles from './proof.module.css';

// S5b, "hum hi bana ke denge" (the owner's ruling D-26, written the way he said it): the company builds the restaurant's QR menu from a photo of its menu, in 1 to 3 working
// days. A dark band (the page's one ink block, between the paper plans and the saffron closing band): the heading and a lead in paper, then THREE ORDER SLIPS hanging from a
// steel rail, the way the owner asked for ("yeh jo slip hanger hai"), then the commitment on a saffron chip and the real <CtaButtons> large (the WhatsApp button exists
// only with a number).
//
// The slips: a rail (one bar across from 768 px, a short bar over each slip on a phone), a clip on each slip, the slip itself in paper with a torn zigzag bottom, an icon
// top left and its number top right in the site's own tracker-node look (a saffron disc with an ink ring), the step in ink. Each hangs at its own small angle and a few px
// lower than the one before, so they feel loose. In ProofSlip.tsx they fall from behind the rail when scrolled to, sway once and stop, and swing again when touched; the
// static twin (no script, Halka mode, reduced motion) is the same slips, tilted and still. Nothing is hidden without script.
//
// Words: all approved (D-26, D-28), in proofCopy.ts; nothing new here. The numerals are real text and the steps are an <ol>, so the order is read aloud as well as seen. The
// icons are decorative, 2 px ink, drawn here. Contrast: paper on ink is about 15.7:1; ink on the paper slip the same; ink on the saffron chip 5.74:1; --muted is never on ink.

/** The resting angle of each slip and how many px lower than the rail's line it hangs from a laptop up. */
const SLIPS = [
  { rest: -2.2, hang: 0 },
  { rest: 1.4, hang: 14 },
  { rest: -0.8, hang: 6 },
] as const;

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

const KEEP_TOGETHER = '1 se 3';

/** The commitment with "1 se 3" kept on one line (the words themselves are unchanged): a line that ends on "1" and starts on "se 3" reads as two numbers. */
function CommitmentText() {
  const [before, after] = PROOF_COPY.promise.split(KEEP_TOGETHER);
  if (after === undefined) return <>{PROOF_COPY.promise}</>;
  return (
    <>
      {before}
      <span className={styles.together}>{KEEP_TOGETHER}</span>
      {after}
    </>
  );
}

export function Proof() {
  // Without a company number the WhatsApp button is not drawn (never a broken link), so the first step does not name it either.
  const hasWhatsapp = whatsappHref(whatsappPrefill()) !== null;
  const steps = [hasWhatsapp ? PROOF_COPY.stepSendWithWhatsapp : PROOF_COPY.stepSend, PROOF_COPY.stepBuild, PROOF_COPY.stepPlace];

  return (
    <section id="proof" className={styles.proof} aria-labelledby="proof-title" data-testid="proof">
      <div className={`${layout.wrap} ${styles.grid}`}>
        <header className={styles.head}>
          <h2 id="proof-title" className={`t-headline ${wordMotion.scroll} ${styles.title}`}>
            <Words text={PROOF_COPY.title} />
          </h2>
          <p className={`t-lead ${styles.lead}`}>{PROOF_COPY.lead}</p>
        </header>

        <div className={styles.rig}>
          <Guide pose="phone" className={styles.guide} sizes="200px" />
          <span className={styles.rail} aria-hidden="true" />
          <ol className={styles.slips} role="list">
            {steps.map((text, index) => (
              <ProofSlip key={index} index={index} rest={SLIPS[index].rest} hang={SLIPS[index].hang}>
                <div className={styles.top}>
                  {ICONS[index]}
                  <span className={styles.num}>{index + 1}</span>
                </div>
                <p className={`t-lead ${styles.text}`}>{text}</p>
              </ProofSlip>
            ))}
          </ol>
        </div>

        <div className={styles.promise}>
          <p className={`t-title ${styles.promiseLine}`}>
            <mark className={styles.mark}>
              <CommitmentText />
            </mark>
          </p>
          <CtaButtons size="large" testIdPrefix="proof-cta" />
        </div>
      </div>
    </section>
  );
}
