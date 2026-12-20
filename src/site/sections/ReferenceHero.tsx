import { COPY } from '@/site/copy/hinglish';
import styles from './referenceHero.module.css';

const FLOW = [
  ['01', 'Scan', 'Table QR se menu', 'Done'],
  ['02', 'Order', 'Guest phone se bheje', 'Done'],
  ['03', 'Kitchen', 'Ticket screen par', 'Live'],
  ['04', 'Bill', 'Counter par ready', 'Next'],
] as const;

/** A photo-free, code-native hero: one clear promise and one real restaurant workflow. */
export function ReferenceHero() {
  return (
    <section className={styles.hero} aria-labelledby="reference-hero-title" data-testid="reference-hero">
      <div className={styles.heroInner}>
        <div className={styles.heroCopy}>
          <p className={styles.kicker}>Dine-in restaurants ke liye</p>
          <h1 id="reference-hero-title">{COPY.hero.headline}</h1>
          <p className={styles.lead}>Guest ke QR se order, kitchen screen par ticket, aur bill counter par.</p>
          <div className={styles.actions}>
            <a className={styles.primaryAction} href="#cta" data-testid="reference-hero-cta">Baat kijiye</a>
            <a className={styles.secondaryAction} href="#faces">Kaise chalta hai</a>
          </div>
          <div className={styles.promiseRow} aria-label="Restonu workflow">
            <span>QR menu</span><i /><span>Staff POS</span><i /><span>Kitchen flow</span>
          </div>
        </div>

        <div className={styles.preview} aria-label="Restonu order flow preview" role="img">
          <div className={styles.previewHeader}>
            <span className={styles.wordmark}>restonu<span>.</span></span>
            <span className={styles.previewMeta}>Table 07 <i /> Open</span>
          </div>
          <div className={styles.previewBody}>
            <div className={styles.previewIntro}>
              <span>Live order flow</span>
              <strong>Ek order, chaar jagah</strong>
            </div>
            <ol className={styles.flowList}>
              {FLOW.map(([number, title, detail, state]) => (
                <li key={number} className={state === 'Live' ? styles.activeStep : undefined}>
                  <span className={styles.stepNumber}>{number}</span>
                  <span className={styles.stepCopy}><strong>{title}</strong><small>{detail}</small></span>
                  <span className={styles.stepState}>{state}</span>
                </li>
              ))}
            </ol>
            <div className={styles.previewFooter}>
              <span>Order #073</span>
              <strong>Next: Bill</strong>
            </div>
          </div>
        </div>
      </div>
      <div className={styles.heroRule} aria-hidden="true"><span>Menu</span><i /><span>Order</span><i /><span>Kitchen</span><i /><span>Bill</span></div>
    </section>
  );
}
