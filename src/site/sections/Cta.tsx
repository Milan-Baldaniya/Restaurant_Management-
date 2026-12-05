import { COPY } from '@/site/copy/hinglish';
import { Plate } from '@/site/art/Plate';
import { CtaButtons } from '@/site/cta/CtaButtons';
import { Parallax } from '@/site/motion/Parallax';
import { AiCaption } from './AiCaption';
import { Words, wordMotion } from './Words';
import layout from './layout.module.css';
import styles from './closing.module.css';

// S6, the call to action (copy-spine.md section 6, storyboard frame 6, film-script C-1, d4-amendments.md). The skip link of the shell jumps here: `id="cta"` and
// `tabIndex={-1}` are the contract (SiteShell.tsx), so focus lands on the section and not only the scroll. The section draws no focus ring of its own (it is not a
// control); the heading underlines instead while the section holds the keyboard's focus, so a keyboard visitor still sees where the skip landed.
//
// The approved headline in two beats (a beat on each line: "Ek message bhejiye." / "Baaki hum dekh lenge"), the real <CtaButtons> large (the last of the page's in-page pairs;
// it carries `data-cta-pair`, so the bar's button slides away while this one is on screen; its test ids are `closing-cta-whatsapp` and
// `closing-cta-callback`, the hero's pair keeps `cta-whatsapp` and `cta-callback`), and the closing picture: the owner at ease, which the picture itself decides is NOT
// looking at the lens (storyboard C-1: up and to the right, at where the phone would arrive), so nothing reads as a testimonial. This component only places it: edge to
// edge on a phone, framed from 768 px, 4:5 like the hero's portrait with the same crop (the top of the picture: the owner's headroom) and the same slow drift
// (src/site/motion/Parallax.tsx, at most 6 % of the frame, a CSS scroll-driven animation) and the one grain tile, the AI caption on its paper pill. While a10 has no file
// <Plate> draws its flat stand-in in the same frame. No time promise and no line that is not approved microcopy: the only words are the headline, the two button labels
// and the AI line.

export interface CtaProps {
  /**
   * Draw the closing picture on a phone (below 768 px). Default true. At 360 x 640 the section is about 1.4 viewports, the picture 0.7 of them: pass false if the
   * page's length budget (design-system-site.md 6.5 item 7) needs that back. From 768 px the picture is always drawn.
   */
  phonePlate?: boolean;
}

export function Cta({ phonePlate = true }: CtaProps) {
  return (
    <section id="cta" tabIndex={-1} className={styles.cta} aria-labelledby="cta-title" data-testid="cta-section">
      <div className={`${layout.wrap} ${styles.grid}`}>
        <div className={styles.copy}>
          <h2 id="cta-title" className={`t-headline ${wordMotion.scroll} ${styles.title}`}>
            <Words text={COPY.cta.headline} beats />
          </h2>
          <CtaButtons size="large" testIdPrefix="closing-cta" />
        </div>

        <figure className={`${layout.bleed} ${styles.plate}`} data-phone={phonePlate ? undefined : 'hidden'}>
          <div className={`${layout.frame} ${styles.frame}`}>
            <Parallax grain>
              <Plate slot="a10_owner_state_ease" alt="" sizes="(min-width: 1024px) 400px, (min-width: 768px) 416px, 100vw" standInAspect="4 / 5" />
            </Parallax>
          </div>
          <AiCaption className={layout.caption} />
        </figure>
      </div>
    </section>
  );
}
