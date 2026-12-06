import type { ReactNode } from 'react';
import { COPY } from '@/site/copy/hinglish';
import { Plate } from '@/site/art/Plate';
import { CtaButtons } from '@/site/cta/CtaButtons';
import { Guide } from '@/site/guide/Guide';
import { StampBadge } from '@/site/marks';
import { Parallax } from '@/site/motion/Parallax';
import { Tilt } from '@/site/motion/Tilt';
import { HERO_ALT } from './copy';
import { Words, wordMotion } from './Words';
import layout from './layout.module.css';
import styles from './hero.module.css';

// S1, the hero (design-system-site.md D4.7 to D4.12, storyboard frame 1, film-script H-1 and H-2, d4-amendments.md, craft-details-motion 1.2 and 1.8). ONE <h1> for the
// whole page: the approved headline in Imbue 300 (the `t-display` role, rising word by word through its masks), then the approved line, the two approved buttons (the real
// <CtaButtons>: WhatsApp is not drawn while the company has no number), the shell's Halka switch under the pair (D4.45) and a strip of four short facts. The hero object
// is the owner's own portrait (a06, calm and proud) in a tall frame, with the blank tent card (a12) overlapping its lower-left corner. The h1 is never over a picture:
// from 1024 px the text is on the left and the frame on the right; on a phone the text comes first and the frame follows, full bleed.
//
// Motion (all CSS but the tilt; every piece has a static twin and nothing is hidden without a script):
//   - load: the h1 words rise (Words), then the line, the buttons, the strip, the frame, the card and the callout's leader, 480 ms each on `settle`, 90 ms apart. NOT
//     <Jelly arrive> on the hero: it hides its shape after hydration and would flash (craft-details 1.2). Off in Halka mode and under reduced motion.
//   - the portrait drifts at most 6 % of the frame as the page scrolls (src/site/motion/Parallax.tsx, a CSS scroll-driven animation);
//   - from a mouse, the frame turns at most 3 degrees toward the pointer (src/site/motion/Tilt.tsx, requestAnimationFrame, desktop only).
// The one paper-grain tile (public/site/grain.png) lies over the frame, the AI caption sits on its paper pill at the figure's bottom-left, to the right of the card.
//
// The crop (--focus 50% 0% in hero.module.css) keeps the portrait's top: the glasses sit about 7 % under the top of the 9:16 picture, and a 4:5 frame shows its top
// 70 %, so the glasses are about 10 % in from the frame's top edge and the chin about 87 % down: the face is inside the 10 % margins.
//
// The callout (a hairline leader drawn on from the card to a small tag) is built only from the approved copy: "Table 7" is a verbatim fragment of the approved lines
// ("Table 7 ka ek order ...", "Table 7 teesri baar ..."), and a tent card on a table is where a table number lives. It is `aria-hidden`: the card's alt text says it.
//
// The stamp (src/site/marks/StampBadge.tsx, the owner's "more art" round) is a round paper sticker on the portrait's top-left corner, built from the approved chapter words, `aria-hidden`; it only covers the
// portrait's empty top-left (background, clear of the glasses and the face) and its offsets per size are in hero.module.css.
//
// New words (NEW: need the owner's nod): the four strip labels and the portrait's alt text. The approved line and headline come from COPY, never respelled here.
// Words are camelCase or capitalised on purpose: `npm run icons:check` reads every quoted lowercase word as a possible Material icon name.


// NEW: needs the owner's nod. Short labels for facts the approved copy already states (COPY.plans.facts, COPY.micro.* and the FAQ): dine-in, three languages,
// payment at the counter, a Free plan.
const TRUST_LABELS = {
  dineIn: 'Dine-in ke liye',
  threeLanguages: 'Hindi, Gujarati, English',
  payAtCounter: 'Payment counter par',
  freePlan: 'Free plan hai',
} as const;

// NEW: needs the owner's nod. The beat of the picture, one short Hinglish line (design-system-site.md section 8).
const PORTRAIT_ALT = 'Restaurant ka maalik, shaant aur santusht';

const TABLE_TAG = 'Table 7';

/** A 24 px grid icon, 2 px ink stroke (currentColor), round caps and joins, decorative: always beside its word. */
function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg className={styles.glyph} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

const TRUST: readonly { key: keyof typeof TRUST_LABELS; icon: ReactNode }[] = [
  {
    // a table with a tent card on it
    key: 'dineIn',
    icon: (
      <Glyph>
        <path d="M3 11h18" />
        <path d="M6 11v8M18 11v8" />
        <path d="M9.5 11 12 5l2.5 6" />
      </Glyph>
    ),
  },
  {
    // two speech bubbles
    key: 'threeLanguages',
    icon: (
      <Glyph>
        <path d="M3 5h11v8H8l-3 3v-3H3z" />
        <path d="M17 9h4v8h-2v3l-3-3h-5v-2" />
      </Glyph>
    ),
  },
  {
    // a counter with a coin put down on it
    key: 'payAtCounter',
    icon: (
      <Glyph>
        <path d="M3 13h18v7H3z" />
        <circle cx="12" cy="7.5" r="3" />
      </Glyph>
    ),
  },
  {
    // a tag
    key: 'freePlan',
    icon: (
      <Glyph>
        <path d="M3.5 4.5h8l9 9-7 7-9-9z" />
        <circle cx="8" cy="9" r="1.4" />
      </Glyph>
    ),
  },
];

// The portrait's width at each viewport (the frame is the grid's 5 of 12 columns from 1024 px, at most 30 rem from 768); the card is 30 % of it.
const PORTRAIT_SIZES = '(min-width: 1024px) 486px, (min-width: 768px) 480px, 100vw';
const CARD_SIZES = '(min-width: 1024px) 146px, (min-width: 768px) 144px, 30vw';

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title" data-testid="hero">
      <div className={`${layout.wrap} ${styles.grid}`}>
        <div className={styles.copy}>
          <h1 id="hero-title" className={`t-display ${wordMotion.load} ${styles.title}`}>
            <Words text={COPY.hero.headline} />
          </h1>
          <p className={`t-lead ${styles.line}`}>{COPY.hero.line}</p>
          <CtaButtons className={styles.cta} />
          <ul className={styles.trust} role="list" data-testid="hero-trust">
            {TRUST.map(({ key, icon }) => (
              <li key={key} className={`t-chip ${styles.chip}`}>
                {icon}
                <span>{TRUST_LABELS[key]}</span>
              </li>
            ))}
          </ul>
        </div>

        <figure className={`${layout.bleed} ${styles.figure}`}>
          <Tilt className={styles.tilt}>
            <div className={`${layout.frame} ${styles.frame}`} data-testid="hero-frame">
              <Parallax grain>
                <Plate slot="a06_owner_state_calm_proud" alt={PORTRAIT_ALT} priority sizes={PORTRAIT_SIZES} />
              </Parallax>
            </div>
          </Tilt>

          <div className={styles.card}>
            <div className={layout.layer}>
              <Plate slot="a12_tent_blank" alt={HERO_ALT.object} sizes={CARD_SIZES} standInAspect="4 / 5" />
            </div>
          </div>

          <div className={styles.callout} aria-hidden="true">
            <svg className={styles.leader} width="44" height="12" viewBox="0 0 44 12" fill="none" focusable="false">
              <line x1="4" y1="6" x2="44" y2="6" pathLength="1" />
              <circle cx="4" cy="6" r="3.5" />
            </svg>
            <span className={`t-chip ${styles.tag}`}>{TABLE_TAG}</span>
          </div>
          <StampBadge className={styles.stamp} />
          <Guide pose="wave" className={styles.guide} sizes="(min-width: 1024px) 260px, 170px" />
        </figure>
      </div>
    </section>
  );
}
