import { COPY } from '@/site/copy/hinglish';
import { Plate } from '@/site/art/Plate';
import { CtaButtons } from '@/site/cta/CtaButtons';
import { Guide } from '@/site/guide/Guide';
import { Parallax } from '@/site/motion/Parallax';
import { ContactFacts } from './ContactFacts';
import { Words, wordMotion } from './Words';
import layout from './layout.module.css';
import styles from './closing.module.css';

// S6, the call to action: a confident closing band on a pale saffron tint (copy-spine.md section 6, storyboard frame 6, film-script C-1, d4-amendments.md). The skip link of the
// shell jumps here: `id="cta"` and `tabIndex={-1}` are the contract (SiteShell.tsx), so focus lands on the section and not only the scroll. The section draws no focus ring of its own
// (it is not a control); the heading underlines instead while the section holds the keyboard's focus, so a keyboard visitor still sees where the skip landed.
//
// The approved headline in two beats, big, in Imbue ("Ek message bhejiye." / "Baaki hum dekh lenge"), the real <CtaButtons> large (the last of the page's in-page pairs; it carries
// `data-cta-pair`, its test ids are `closing-cta-whatsapp` and `closing-cta-callback`, the hero's pair keeps `cta-whatsapp` and `cta-callback`), the owner's portrait, and the contact
// facts (WhatsApp, Call, Email) which are drawn only for the numbers and the address the company really has: none today, so none is drawn (ContactFacts.tsx).
//
// The portrait: the owner at ease, which the picture itself decides is NOT looking at the lens (storyboard C-1: up and to the right, at where the phone would arrive), so nothing reads
// as a testimonial. It is a print: a 4:5 frame (the hero's portrait, the same crop, the top of the picture, where the owner's headroom is) inside a paper border with a hairline, a
// degree off level like the slips of the block above, with the same slow drift (src/site/motion/Parallax.tsx, at most 6 % of the frame, a CSS scroll-driven animation) and the one grain
// tile. It is drawn at every width: a smaller print under the buttons on a phone, beside the text from 768 px. While a10 has no file <Plate> draws its flat stand-in in the same frame.
// No time promise and no line that is not approved: the only words are the headline, the two button labels and, where they exist, the three fact labels (closingCopy.ts, NEW).

export interface CtaProps {
  /**
   * No longer used: the portrait is drawn at every width now (a smaller print under the buttons on a phone). The prop stays only so a page that still passes it keeps compiling;
   * drop it from the page when convenient.
   */
  phonePlate?: boolean;
}

export function Cta(_props: CtaProps) {
  return (
    <section id="cta" tabIndex={-1} className={styles.cta} aria-labelledby="cta-title" data-testid="cta-section">
      <div className={`${layout.wrap} ${styles.grid}`}>
        <div className={styles.copy}>
          <h2 id="cta-title" className={`t-headline ${wordMotion.scroll} ${styles.title}`}>
            <Words text={COPY.cta.headline} beats />
          </h2>
          <CtaButtons size="large" testIdPrefix="closing-cta" />
          <Guide pose="thumbs" fade className={styles.guide} sizes="220px" />
        </div>

        <figure className={styles.plate}>
          <div className={`${layout.frame} ${styles.frame}`}>
            <Parallax grain>
              <Plate slot="a10_owner_state_ease" alt="" sizes="(min-width: 1024px) 416px, (min-width: 768px) 256px, 240px" standInAspect="4 / 5" />
            </Parallax>
          </div>
        </figure>

        <ContactFacts className={styles.contactRow} />
      </div>
    </section>
  );
}
