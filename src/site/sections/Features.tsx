import type { CSSProperties } from 'react';
import { Guide } from '@/site/guide/Guide';
import { AWNING_HEIGHT, Awning } from '@/site/marks';
import { FeatureCard } from './FeatureCard';
import { FeatureMore } from './FeatureMore';
import { FEATURE_SCENES } from './featureScenes';
import { FEATURE_CARDS, FEATURES_COPY, type FeatureId } from './featuresCopy';
import { Words, wordMotion } from './Words';
import layout from './layout.module.css';
import styles from './features.module.css';

// The section hangs from a striped, scalloped AWNING (src/site/marks/Awning.tsx, the owner's "more art" round) across its top edge: a decorative `aria-hidden` SVG that adds its own height (AWNING_HEIGHT,
// written to `--awning-h` here) to the section's top padding, so the heading keeps its spacing.
//
// The Features section (id="features"): a bento of nine coloured cards, each one PERFORMING its feature as a small scene (featureScenes.tsx) that plays once when
// 60 % of the card is on screen and again on hover or tap, and then the collapsible "more" panel (FeatureMore.tsx) with the other things the product does. The
// section is a full-bleed sand band (the page changes colour from block to block); the cards are the colours of the site's own palette (ink, saffron, the tints, paper:
// the table is in features.module.css) and a second colour fills a card from its bottom edge on hover, focus or tap. The look is the site's own (1 px hairline where a
// card is light, 2 px ink strokes, radii 26 / 14, no shadow blur, no gradient); the family resemblance with the plans cards is the Free / Pro chip. It is built from
// the product's own objects and UI states (a QR, a price field, an offer code, table tents, a kitchen ticket, a bell and the five-step status, a tax invoice, role
// chips, language chips), not from RasoiDesk's (no receipt tape, ledger, corkboard or mascot).
//
// Layout (features.module.css): phones one column with the scene above the title; from 768 px two columns (the Orders card spans both); from 1024 px four columns by
// three rows: the QR and Bill cards two rows tall, the Orders card two columns wide, so the twelve cells are filled by nine cards with no hole. DOM order is reading
// order: the grid places the cards, nothing is moved by CSS `order`.
//
// A SERVER component: the heading, the cards' words, the scenes' end state and the "more" chips are in the first HTML. Only <FeatureCard> is a client component.
// The heading rises word by word as it scrolls into view (wordMotion.scroll, CSS only).

const IDS = Object.keys(FEATURE_CARDS) as FeatureId[];

export function Features() {
  return (
    <section id="features" className={styles.features} style={{ '--awning-h': `${AWNING_HEIGHT}px` } as CSSProperties} aria-labelledby="features-title" data-testid="features">
      <Awning />
      <div className={`${layout.wrap} ${styles.grid}`}>
        <header className={`${layout.head} ${styles.head}`}>
          <h2 id="features-title" className={`t-headline ${wordMotion.scroll} ${styles.heading}`}>
            <Words text={FEATURES_COPY.headline} />
          </h2>
          <p className={`t-lead ${styles.lead}`}>{FEATURES_COPY.lead}</p>
          <Guide pose="point" flip className={styles.guide} sizes="260px" />
        </header>

        <ul className={styles.list}>
          {IDS.map((id, index) => {
            const { plan, title, line } = FEATURE_CARDS[id];
            const Scene = FEATURE_SCENES[id];
            return (
              <FeatureCard key={id} id={id} plan={plan} title={title} line={line} index={index}>
                <Scene />
              </FeatureCard>
            );
          })}
        </ul>

        <FeatureMore />
      </div>
    </section>
  );
}
