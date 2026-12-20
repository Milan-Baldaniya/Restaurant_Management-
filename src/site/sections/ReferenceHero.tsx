import Image from 'next/image';
import { Plate } from '@/site/art/Plate';
import { COPY } from '@/site/copy/hinglish';
import styles from './referenceHero.module.css';

/** Desktop keeps the owner's supplied banner; phones use an art-directed composition built from the site's real QR standee plate. */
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
        <div className={styles.mobileCopy}>
          <p className={styles.mobileKicker}>Rasoi se counter tak</p>
          <div className={styles.mobileTitle} aria-hidden="true">{COPY.hero.headline}</div>
          <p className={styles.mobileLead}>Menu, order, kitchen aur bill. Sab ek hi flow mein.</p>
          <div className={styles.mobileActions}>
            <a className={styles.mobileCta} href="#cta" data-testid="reference-hero-cta-mobile">Baat kijiye</a>
            <a className={styles.mobileSecondary} href="#faces">Kaise chalta hai</a>
          </div>
        </div>

        <div className={styles.mobileScene} aria-label="Restonu table QR, scan se bill tak" role="img">
          <div className={styles.mobileSceneFrame}>
            <Plate slot="a13_tent_glow" alt="Restonu table QR standee on a restaurant counter" priority sizes="(max-width: 767px) 100vw" className={styles.mobileSceneImage} />
            <div className={styles.sceneNote}>
              <span className={styles.sceneNoteIndex}>01 / 04</span>
              <strong>Scan karo</strong>
              <span>Menu phone par</span>
            </div>
          </div>
          <div className={styles.sceneRail} aria-hidden="true">
            <span>QR</span><i /><span>ORDER</span><i /><span>BILL</span>
          </div>
        </div>
      </div>
    </section>
  );
}
