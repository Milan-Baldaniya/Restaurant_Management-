import Link from 'next/link';
import { whatsappPrefill } from '@/lib/leads';
import { whatsappHref } from '@/lib/site';
import { FAQ_HEADING, faqItems, type FaqPart } from './copy';
import { Guide } from '@/site/guide/Guide';
import { Words, wordMotion } from './Words';
import layout from './layout.module.css';
import styles from './faq.module.css';

// The FAQ (gap-audit G02 and G03, market-teardown section 3 item 7): nine questions in the approved Hinglish voice, as native <details> (no script, the keyboard
// works, find-in-page opens a closed answer), one open at a time where the browser supports `name`. Only TRUE answers, drawn from the claims register
// (copy-spine.md), v1-carryover.md and the code. What the owner or his CA must still supply is left OUT, not guessed: what happens when the internet drops, the GST
// invoice, who sets up the menu for him (the answer says only that he edits it in the back office), any price. Every line is NEW (src/site/sections/copy.ts),
// so the whole block waits for the owner's nod. No jelly (the closed list of jelly, D4.41), no haptic, no motion but the native open.
//
// The last answer names a button only when it is drawn: without a company number there is no WhatsApp button.

function Answer({ parts }: { parts: readonly FaqPart[] }) {
  return (
    <p className={`t-body ${styles.answer}`}>
      {parts.map((part, index) =>
        typeof part === 'string' ? (
          part
        ) : part.href.startsWith('/') ? (
          <Link key={index} href={part.href} className={styles.link}>
            {part.text}
          </Link>
        ) : (
          <a key={index} href={part.href} className={styles.link}>
            {part.text}
          </a>
        ),
      )}
    </p>
  );
}

export function Faq() {
  const items = faqItems(whatsappHref(whatsappPrefill()) !== null);
  return (
    <section id="faq" className={styles.faq} aria-labelledby="faq-title" data-testid="faq">
      <div className={`${layout.wrap} ${styles.grid}`}>
        <header className={`${layout.head} ${styles.head}`}>
          <h2 id="faq-title" className={`t-headline ${wordMotion.scroll} ${styles.title}`}>
            <Words text={FAQ_HEADING} />
          </h2>
          <Guide pose="front" className={styles.guide} sizes="110px" />
        </header>

        <div className={styles.list} data-testid="faq-list">
          {items.map((item) => (
            <details key={item.id} name="faq" className={`${styles.item} rise`}>
              <summary className={`t-lead ${styles.question}`}>
                <span className={styles.text}>{item.q}</span>
                <svg className={styles.icon} viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
                  <path d="M5 12h14" />
                  <path className={styles.bar} d="M12 5v14" />
                </svg>
              </summary>
              <Answer parts={item.a} />
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
