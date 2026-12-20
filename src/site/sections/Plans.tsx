import type { CSSProperties } from 'react';
import { COPY, type Plan } from '@/site/copy/hinglish';
import { Plate } from '@/site/art/Plate';
import { CallbackButton, WhatsappButton } from '@/site/cta/CtaButtons';
import { Scribble } from '@/site/marks';
import { whatsappPrefill } from '@/lib/leads';
import { whatsappHref } from '@/lib/site';
import { Chip } from './Chip';
import { Words, wordMotion } from './Words';
import layout from './layout.module.css';
import styles from './plans.module.css';

// S5, product and plans clarity (copy-spine.md section 5, storyboard frame 6, film-script S5, d4-amendments.md). Every word on the section is one of the seven
// approved facts of COPY.plans.facts, verbatim; nothing is added, and no price is written (the approved closing fact says the price is told on WhatsApp).
//
// The facts are CLASSIFIED here, by plan, from the approved strings (no change to the copy): which column a fact sits in, or that it holds for both.
//   "Dine-in restaurants ke liye bana hai"                     neutral   the h2
//   "Yeh delivery app nahi hai"                                neutral   the line under it
//   "Free mein: table ka QR, menu, offers, apna logo ..."      FREE      the Free column
//   "Pro mein Free ka sab kuch, aur order, kitchen screen ..." PRO       the Pro column
//   "Payment counter par hota hai: Cash ya UPI. ..."           neutral   a plain row under the columns
//   "Staff ke liye alag login: owner, manager, cook"           PRO       the Pro column, with the Pro chip: staff logins are Pro-only (FREE_MODULES in
//                                                                        src/lib/platform/plans.ts has no `staff`; gap audit G04)
//   "Plan ka daam: WhatsApp par baat karke batate hain"        neutral   the closing line, with the WhatsApp button
// A fact this table does not know (a later addition to the copy) is drawn as a plain neutral row, never dropped.
//
// Two calm columns, Free | Pro, each named by its chip (the chip is the column's accessible name: colour never carries the plan alone, D4.21). No icons, no three
// equal cards. The two columns arrive in place (opacity and 8 px, scrubbed with the scroll where the browser can). The picture is the card, lit, alone with its
// tumbler: no face, so nothing reads as a testimonial; it pushes in 5 % as it crosses the screen. The AI caption sits in its figure.
//
// Two hand-made marks (src/site/marks, the owner's "more art" round), both decorative and with a static twin: a saffron SCRIBBLE under "nahi hai" in the "Yeh delivery app nahi hai" line (drawn on as it scrolls
// into view), and a TABLE TENT pinned to the top-right corner of the Free card that stands up as it scrolls into view (it hangs 28 px above the card, which is less than the 40 px
// gap under the heading block, so it never touches the line above or the scribble's return stroke; its other 46 px are in the card's empty top-right, clear of the chip and of the first fact).
//
// Kinds are camelCase with a capital on purpose: `npm run icons:check` reads every quoted lowercase word as a possible Material icon name.

type FactKind = 'dineIn' | 'notDelivery' | 'freePlan' | 'proPlan' | 'staffLogin' | 'paymentAtCounter' | 'priceOnWhatsapp' | 'otherFact';

/** How an approved fact is recognised: by the start of its words. */
const KIND_OF_START: ReadonlyArray<readonly [start: string, kind: FactKind]> = [
  ['Dine-in', 'dineIn'],
  ['Yeh delivery', 'notDelivery'],
  ['Free mein', 'freePlan'],
  ['Pro mein', 'proPlan'],
  ['Staff ke liye', 'staffLogin'],
  ['Payment', 'paymentAtCounter'],
  ['Plan ka daam', 'priceOnWhatsapp'],
];

/** The plan a kind of fact belongs to, or null when it holds for both. */
const PLAN_OF_KIND: Readonly<Record<FactKind, Plan | null>> = {
  dineIn: null,
  notDelivery: null,
  freePlan: 'Free',
  proPlan: 'Pro',
  staffLogin: 'Pro',
  paymentAtCounter: null,
  priceOnWhatsapp: null,
  otherFact: null,
};

interface Fact {
  text: string;
  kind: FactKind;
}

const FACTS: readonly Fact[] = COPY.plans.facts.map((text) => ({ text, kind: KIND_OF_START.find(([start]) => text.startsWith(start))?.[1] ?? 'otherFact' }));

const textOf = (kind: FactKind): string | undefined => FACTS.find((fact) => fact.kind === kind)?.text;
const inPlan = (plan: Plan): readonly string[] => FACTS.filter((fact) => PLAN_OF_KIND[fact.kind] === plan).map((fact) => fact.text);
// The plan-neutral facts that have no place of their own above, in the order of the copy: the payment line, and anything added to the copy later.
const HAS_OWN_PLACE: readonly FactKind[] = ['dineIn', 'notDelivery', 'priceOnWhatsapp'];
const PLAIN_ROWS: readonly string[] = FACTS.filter((fact) => PLAN_OF_KIND[fact.kind] === null && !HAS_OWN_PLACE.includes(fact.kind)).map((fact) => fact.text);

// The one phrase of the "not a delivery app" line that carries its message, its closing words: the Scribble draws a saffron hand-made underline under it (the words stay the
// approved ones and stay real text; if the line ever ends differently it is simply drawn plain).
const SCRIBBLED_TAIL = 'nahi hai';

function withScribble(line: string) {
  if (!line.endsWith(SCRIBBLED_TAIL)) return line;
  return (
    <>
      {line.slice(0, line.length - SCRIBBLED_TAIL.length)}
      <Scribble>{SCRIBBLED_TAIL}</Scribble>
    </>
  );
}

function PlanColumn({ plan, facts, order }: { plan: Plan; facts: readonly string[]; order: number }) {
  const chipId = `plans-chip-${plan}`;
  return (
    <div className={styles.col} role="group" aria-labelledby={chipId} style={{ '--n': order } as CSSProperties} data-plan={plan}>
      <Chip plan={plan} id={chipId} />
      {/* The table tent stands up on the Free card: the table QR is what Free is. Decorative. */}
      {plan === 'Free' ? (
        <Plate
          slot="a13_tent_glow"
          alt=""
          priority
          sizes="128px"
          className={styles.tentImage}
        />
      ) : null}
      <ul className={styles.facts}>
        {facts.map((fact) => (
          <li key={fact} className={`t-lead ${styles.fact}`}>
            {fact}
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface PlansProps {
  /**
   * Draw the lit card's picture on a phone (below 768 px). Default true. At 360 x 640 the section is about 2.2 viewports, the picture 0.56 of them: pass false if
   * the page's length budget (design-system-site.md 6.5 item 7) needs that back. From 768 px the picture is always drawn.
   */
  phonePlate?: boolean;
}

export function Plans({ phonePlate = true }: PlansProps) {
  const headline = textOf('dineIn') ?? COPY.plans.facts[0];
  const notDelivery = textOf('notDelivery');
  const price = textOf('priceOnWhatsapp');
  // Without a company number the WhatsApp button is not drawn (never a broken link): the call-back button, filled, stands in for it.
  const hasWhatsapp = whatsappHref(whatsappPrefill()) !== null;

  return (
    <section id="plans" className={styles.plans} aria-labelledby="plans-title" data-testid="plans">
      <div className={`${layout.wrap} ${styles.grid}`}>
        <header className={`${layout.head} ${styles.head}`}>
          <h2 id="plans-title" className={`t-headline ${wordMotion.scroll} ${styles.title}`}>
            <Words text={headline} />
          </h2>
          {notDelivery ? <p className={`t-lead ${styles.lead}`}>{withScribble(notDelivery)}</p> : null}
        </header>

        <div className={styles.compare}>
          <PlanColumn plan="Free" facts={inPlan('Free')} order={0} />
          <PlanColumn plan="Pro" facts={inPlan('Pro')} order={1} />
        </div>

        {PLAIN_ROWS.length > 0 ? (
          <div className={styles.plain}>
            {PLAIN_ROWS.map((row) => (
              <p key={row} className={`t-lead ${styles.row}`}>
                {row}
              </p>
            ))}
          </div>
        ) : null}

        {price ? (
          <div className={styles.price}>
            <p className={`t-title ${styles.priceLine}`}>{price}</p>
            <div className={styles.action}>
              {hasWhatsapp ? <WhatsappButton testId="plans-cta-whatsapp" /> : <CallbackButton variant="primary" testId="plans-cta-callback" />}
            </div>
          </div>
        ) : null}

        <figure className={`${layout.bleed} ${styles.plate}`} data-phone={phonePlate ? undefined : 'hidden'}>
          <div className={`${layout.frame} ${styles.frame}`}>
            <div className={`${layout.layer} ${layout.scrubPush}`}>
              <Plate slot="a13_tent_glow" alt="" sizes="(min-width: 1024px) 384px, (min-width: 768px) 416px, 100vw" />
            </div>
          </div>
        </figure>
      </div>
    </section>
  );
}
