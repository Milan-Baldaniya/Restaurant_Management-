import Image from 'next/image';
import { SeasonalBrandImage } from '@/site/SeasonalBrandImage';
import styles from './referenceHero.module.css';

/** The owner's supplied hero banner, kept as one finished visual so its logo, copy and QR composition stay exact. */
export function ReferenceHero() {
  return (
    <section className={styles.hero} aria-labelledby="reference-hero-title" data-testid="reference-hero">
      <h1 id="reference-hero-title" className={styles.visuallyHidden}>
        Smart QR Menus, Effortless Dining
      </h1>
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
          <SeasonalBrandImage className={styles.mobileLogo} alt="Restonu" sizes="168px" />
          <div className={styles.mobileTitle} aria-hidden="true">
            <span>Smart QR Menus</span>
            <span>Effortless Dining</span>
          </div>
          <a className={styles.mobileCta} href="#cta" data-testid="reference-hero-cta-mobile">
            BOOK NOW
          </a>
        </div>

        <div className={styles.mobileArt} aria-hidden="true">
          <Image
            className={styles.mobileArtImage}
            src="/site/hero-banner-reference.png"
            alt=""
            fill
            sizes="100vw"
          />
        </div>
      </div>
    </section>
  );
}
