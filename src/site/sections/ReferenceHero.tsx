import Image from 'next/image';
import styles from './referenceHero.module.css';

/** The owner's supplied hero banner, kept as one finished visual so its logo, copy and QR composition stay exact. */
export function ReferenceHero() {
  return (
    <section className={styles.hero} aria-labelledby="reference-hero-title" data-testid="reference-hero">
      <h1 id="reference-hero-title" className={styles.visuallyHidden}>
        Smart QR Menus, Effortless Dining
      </h1>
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
    </section>
  );
}
