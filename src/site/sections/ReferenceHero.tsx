import Image from 'next/image';
import { Plate } from '@/site/art/Plate';
import { COPY } from '@/site/copy/hinglish';
import styles from './referenceHero.module.css';

/** Desktop keeps the owner's supplied banner; phones get a scroll-led Table 7 scene built from the site's real plates. */
export function ReferenceHero() {
  return (
    <section className={styles.hero} aria-labelledby="reference-hero-title" data-testid="reference-hero">
      <h1 id="reference-hero-title" className={styles.visuallyHidden}>{COPY.hero.headline}</h1>
      <div className={styles.desktop} data-testid="reference-hero-desktop">
        <Image
          className={styles.image}
          src="/site/hero-banner-reference.png"
          alt="Restonu Smart QR Menus Effortless Dining banner with a QR menu, phone, table tent and restaurant guide"
          width={4269}
          height={2400}
          priority
          sizes="100vw"
        />
        <a className={styles.bookNow} href="#cta" aria-label="Book now" data-testid="reference-hero-cta" />
      </div>

      <div className={styles.mobile} data-testid="reference-hero-mobile">
        <div className={styles.mobileStory}>
          <div className={styles.mobileSticky}>
            <div className={styles.storyMeta} aria-hidden="true">
              <span>TABLE 07</span><i /><span>13:30</span><i /><span>COUNTER CAM</span>
            </div>

            <div className={styles.storyCopy}>
              <p className={styles.mobileKicker}>Restaurant ka asli upgrade</p>
              <div className={styles.mobileTitle} aria-hidden="true">Ek scan.<br /><em>Poora counter.</em></div>
              <p className={styles.mobileLead}>Guest ke phone se kitchen tak — order ek hi line mein chalta hai.</p>
            </div>

            <div className={styles.parallaxStage} aria-label="Table 7 ka order: QR scan, kitchen ticket aur bill" role="img">
              <div className={[styles.stageLayer, styles.stageBack].join(' ')}>
                <Plate slot="a11_plate_empty" alt="Restaurant counter ready for a table order" priority sizes="(max-width: 767px) 100vw" />
              </div>
              <div className={styles.stageWash} aria-hidden="true" />
              <div className={[styles.stageLayer, styles.stageTicket].join(' ')}>
                <Plate slot="a15_plate_slips" alt="Kitchen order slips on a counter" sizes="(max-width: 767px) 45vw" />
              </div>
              <div className={[styles.stageLayer, styles.stageTent].join(' ')}>
                <Plate slot="a13_tent_glow" alt="Restonu QR standee at Table 7" sizes="(max-width: 767px) 75vw" />
              </div>
              <div className={[styles.stageLayer, styles.stagePhone].join(' ')}>
                <Plate slot="a18_plate_phone" alt="Restaurant order opening on a phone" sizes="(max-width: 767px) 36vw" />
              </div>
              <div className={[styles.stageLayer, styles.stageBell].join(' ')}>
                <Plate slot="a16_plate_bell" alt="Service bell on a restaurant counter" sizes="(max-width: 767px) 28vw" />
              </div>
              <div className={styles.stageRoute} aria-hidden="true"><i /><i /><i /></div>
              <div className={styles.stageLabel} aria-hidden="true"><span>01</span><strong>Scan karo</strong><small>menu phone par</small></div>
            </div>

            <div className={styles.storyFooter}>
              <a className={styles.mobileCta} href="#cta" data-testid="reference-hero-cta-mobile">Apna counter dekho</a>
              <span className={styles.scrollCue}><i /> Scroll karo — flow dekho</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
