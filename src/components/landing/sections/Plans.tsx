'use client';

import { EntIcon } from '@/design-system/ent';
import { TicketShell } from '@/components/restaurant/TicketShell';
import { useLandingCopy, type PlanCopy } from '../copy';
import styles from '../landing.module.css';

function PlanTicket({ id, plan, tone }: { id: 'free' | 'pro'; plan: PlanCopy; tone: string }) {
  return (
    <TicketShell
      label={`${plan.name}: ${plan.tagline}`}
      testId={`plan-${id}`}
      tone={tone}
      header={
        <div className="flex flex-col gap-0.5">
          <p className="m-0 text-m3-title-large">{plan.name}</p>
          <p className="m-0 text-m3-body-medium">{plan.tagline}</p>
        </div>
      }
    >
      <ul className="m-0 flex list-none flex-col gap-3 px-4 py-5 pb-6">
        {plan.items.map((item) => (
          <li key={item} className="flex items-start gap-3 text-m3-body-large">
            <EntIcon name="check" size={20} className="mt-0.5 shrink-0 text-primary" />
            <span className="min-w-0">{item}</span>
          </li>
        ))}
      </ul>
    </TicketShell>
  );
}

/**
 * Free and Pro as two kitchen tickets (the product's own signature object), each listing what is really in the plan. There is no
 * price: the company talks to each restaurant.
 */
export function Plans() {
  const c = useLandingCopy();
  return (
    <section id="plans" aria-labelledby="plans-title" className={`${styles.anchor} bg-surface-container-low`}>
      <div className="mx-auto w-full max-w-6xl px-4 py-12 m3-medium:px-6 m3-medium:py-16">
        <h2 id="plans-title" className="m-0 mb-8 max-w-3xl text-m3-headline-medium m3-medium:text-m3-headline-large">
          {c.plans.title}
        </h2>
        <div className="grid items-start gap-6 m3-medium:grid-cols-2 m3-large:max-w-4xl">
          <PlanTicket id="free" plan={c.plans.free} tone="bg-secondary-container text-on-secondary-container" />
          <PlanTicket id="pro" plan={c.plans.pro} tone="bg-primary-container text-on-primary-container" />
        </div>
      </div>
    </section>
  );
}
