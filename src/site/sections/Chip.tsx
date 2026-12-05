import type { Plan } from '@/site/copy/hinglish';
import styles from './chip.module.css';

// The Free / Pro chip (design-system-site.md 7.2): a non-interactive <span>, 28 px high, a 2 px ink ring on BOTH, sentence case, no icon. Free is paper,
// Pro is saffron (ink text 5.74:1): the saffron token may be used here because the chip only exists from the turn on (D4.17). The
// plan is always the word in the chip (D4.21: colour never carries the meaning alone). The story's chips are built from the same section of the document with
// the same construction, so they match this one.
//
//   <Chip plan="Pro" />            id / className are optional (a column can name itself by the chip's id with aria-labelledby).

export interface ChipProps {
  plan: Plan;
  id?: string;
  className?: string;
}

export function Chip({ plan, id, className }: ChipProps) {
  return (
    <span id={id} className={['t-chip', styles.chip, plan === 'Pro' ? styles.pro : styles.free, className].filter(Boolean).join(' ')} data-plan={plan}>
      {plan}
    </span>
  );
}
