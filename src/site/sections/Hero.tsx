import { COPY } from '@/site/copy/hinglish';
import { Plate } from '@/site/art/Plate';
import { CtaButtons } from '@/site/cta/CtaButtons';
import { HalkaSwitch } from '@/site/shell/HalkaSwitch';
import { AiCaption } from './AiCaption';
import { HERO_ALT } from './copy';
import { Words, wordMotion } from './Words';
import layout from './layout.module.css';
import styles from './hero.module.css';

// S1, the hero (design-system-site.md D4.7 to D4.12, storyboard frame 1, film-script H-1 and H-2, d4-amendments.md). One <h1> for the whole page: the approved
// headline, set in Imbue 300 (the `t-display` role), then the approved line and the two approved buttons (the real <CtaButtons>: WhatsApp is not drawn while the
// company has no number), then the shell's Halka switch (D4.45: on the first screen, under the pair). Beside or below them, ONE figure of two plates: the tent
// card (the hero object, with a 4 % push on load and nothing else) and the owner calm and quiet (a still, no push), the AI caption on a paper pill at the figure's
// bottom-left. The h1 is never over a picture: on a phone the text comes first and the plates start where the first screen ends; from 1024 px the h1 spans the
// top and the line, buttons and plates sit under it.
//
// The h1 rises word by word once through its masks (CSS only, off in Halka mode and under reduced motion); it starts at the first frame, so nothing delays its
// first paint, there is no loader and no hidden state. The line and the buttons settle in right behind it. The pair is the page's one in-page pair of S1 and
// carries `data-cta-pair` (set by <CtaButtons>), which the shell watches. `data-tracker-start` is the story's, not here.
//
// The saffron rule (D4.17, film-script veto 1): before the turn the only orange on screen is the CTA, so the object is the BLANK card (a12). `glow` crossfades the
// glowing card (a13) over it as the push ends: it is there for the day the owner wants the glow in the hero, and it is off by default.

export interface HeroProps {
  /** Draw the shell's <HalkaSwitch /> under the CTA pair (default). Pass false when <SiteShell> keeps it in its own footer (its default `halka="footer"`). */
  halka?: boolean;
  /** Crossfade the glowing card (a13) over the blank one (a12) as the push ends. Default false: saffron is spent at the turn (D4.17). */
  glow?: boolean;
}

// Each plate is drawn at half the width of a phone, or a fixed 256 px from 768 px (the figure is at most 32 rem wide from there).
const SIZES = '(min-width: 768px) 256px, 50vw';

export function Hero({ halka = true, glow = false }: HeroProps) {
  return (
    <section className={styles.hero} aria-labelledby="hero-title" data-testid="hero">
      <div className={`${layout.wrap} ${styles.grid}`}>
        <h1 id="hero-title" className={`t-display ${wordMotion.load} ${styles.title}`}>
          <Words text={COPY.hero.headline} />
        </h1>

        <div className={styles.copy}>
          <p className={`t-lead ${styles.line}`}>{COPY.hero.line}</p>
          <CtaButtons className={styles.cta} />
          {halka ? (
            <div className={styles.halka}>
              <HalkaSwitch />
            </div>
          ) : null}
        </div>

        <figure className={`${layout.bleed} ${styles.plates}`}>
          <div className={styles.pair}>
            <div className={`${layout.frame} ${styles.frame}`}>
              <div className={`${layout.layer} ${layout.loadPush}`}>
                <Plate slot="a12_tent_blank" alt={HERO_ALT.object} priority sizes={SIZES} />
                {glow ? (
                  <div className={styles.glow}>
                    <Plate slot="a13_tent_glow" alt="" sizes={SIZES} />
                  </div>
                ) : null}
              </div>
            </div>
            <div className={`${layout.frame} ${styles.frame}`}>
              <div className={layout.layer}>
                <Plate slot="a06_owner_state_calm_proud" alt={HERO_ALT.owner} sizes={SIZES} />
              </div>
            </div>
          </div>
          <AiCaption className={layout.caption} />
        </figure>
      </div>
    </section>
  );
}
