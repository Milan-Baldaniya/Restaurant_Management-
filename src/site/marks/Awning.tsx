import styles from './awning.module.css';

// The AWNING (the owner's "more art" round, in our own ink-and-paper hand): the striped, scalloped awning of a restaurant, hung across the top of the Features band. Saffron and paper stripes
// 60 px wide, a 6 px ink rail at the top, an 18 px straight valance and a half-circle scallop under every stripe (so a scallop hangs 30 px into the section), the scallops
// outlined in 2 px ink like every stroke on the site. Drawn as ONE inline SVG in px units (no pattern tile, so no hairline seams between tiles): the whole valance in
// paper, the saffron stripes laid over it, then the hem line. The SVG is 51 stripes wide (3060 px, an odd number so the middle stripe is centred under the middle of the
// page) and is centred inside a box that clips it, so it spans the section at any width up to a very wide monitor without ever making the page scroll sideways.
//
// The section that carries it must be `position: relative`, put the Awning first, and ADD `AWNING_HEIGHT` to its top padding (features.module.css does:
// `padding-top: calc(var(--section-pad) + var(--awning-h))`, with `--awning-h` written by Features.tsx from this file's constant, so the number lives in one place).
//
// Motion: while the section scrolls in, the hem sways a little (a skew of at most 4 degrees from the rail, scrubbed by the scroll with a named view timeline, one pass,
// back to rest). The static twin is the same picture: the keyframes start and end at rest, and Halka mode, reduced motion and browsers without scroll-driven animations
// just show it. Decorative: `aria-hidden`, never takes a click. Server component, no words, colours are root tokens (see awning.module.css).

/** The whole awning's height in px: the rail, the valance, the scallops and the outer half of the hem stroke. */
export const AWNING_HEIGHT = 56;

const STRIPE = 60;
const RAIL = 6;
const VALANCE = 18;
const HEM = RAIL + VALANCE;
const RADIUS = STRIPE / 2;
const COUNT = 51;
const SPAN = COUNT * STRIPE;

const stripes = Array.from({ length: COUNT }, (_, index) => index);

/** One stripe from the rail down to its scallop. */
const stripeD = (index: number) => {
  const left = index * STRIPE;
  return `M${left} ${RAIL}H${left + STRIPE}V${HEM}A${RADIUS} ${RADIUS} 0 0 1 ${left} ${HEM}Z`;
};

/** Every scallop's half circle, right to left, as one continuous run of arcs. */
const ARCS = stripes.map((index) => `A${RADIUS} ${RADIUS} 0 0 1 ${SPAN - (index + 1) * STRIPE} ${HEM}`).join('');

/** The hem line: the arcs on their own. */
const HEM_D = `M${SPAN} ${HEM}${ARCS}`;

/** The whole valance in one shape: the rail's underside, the straight band and every scallop. */
const VALANCE_D = `M0 ${RAIL}H${SPAN}V${HEM}${ARCS}Z`;

/** The stitching: a smaller half circle inside every scallop, 6 px in from the hem, drawn as a dotted line (round dots, see awning.module.css). */
const STITCH = RADIUS - 6;
const STITCH_D = stripes
  .map((index) => `M${(index + 1) * STRIPE - 6} ${HEM}A${STITCH} ${STITCH} 0 0 1 ${index * STRIPE + 6} ${HEM}`)
  .join('');

// The odd stripes are saffron: the middle one (index 25) is then saffron and the colours mirror around the middle of the page.
const SAFFRON_D = stripes.filter((index) => index % 2 === 1).map(stripeD).join('');

export interface AwningProps {
  className?: string;
}

export function Awning({ className }: AwningProps) {
  return (
    <div className={[styles.awning, className].filter(Boolean).join(' ')} aria-hidden="true" data-testid="awning">
      <div className={styles.sway}>
        <svg className={styles.art} width={SPAN} height={AWNING_HEIGHT} viewBox={`0 0 ${SPAN} ${AWNING_HEIGHT}`} focusable="false">
          <path className={styles.paper} d={VALANCE_D} />
          <path className={styles.saffron} d={SAFFRON_D} />
          <path className={styles.stitch} d={STITCH_D} />
          <path className={styles.hem} d={HEM_D} />
          <rect className={styles.rail} width={SPAN} height={RAIL} />
        </svg>
      </div>
    </div>
  );
}
