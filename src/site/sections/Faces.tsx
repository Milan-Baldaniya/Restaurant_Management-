import { COPY } from '@/site/copy/hinglish';
import { Clip } from '@/site/art/Clip';
import { getClip } from '@/site/art/manifest';
import { Words, wordMotion } from './Words';
import layout from './layout.module.css';
import styles from './faces.module.css';

// "Ek order, teen log" (D-35): the owner's three face-led clips, one per step of the order, as a dark band right after the pinned story. They are NOT part of the
// scroll-driven stage (that is a function of the scroll position alone and would have to be re-timed); here each clip plays once, muted, when it is on screen (<Clip>:
// one decoder at a time, a poster and a still frame as the static twin, nothing under reduced motion).
//   Scan     the owner puts the table's QR tent card on the table        (A44, T-2)
//   Kitchen  the cook reads the order slip and is puzzled by it          (A45, P-06)
//   Serve    the waiter sets the plate on the table, the tray at his hip (A46)
// The captions are the approved chapter labels and lines (COPY.how.steps). New words: the heading and the three alt texts (they wait for the owner's nod).
//
// Phone: a row of three 9:16 frames that scrolls sideways with snap (the first is a little over half the screen wide, so the next one shows). From 768 px: three
// columns. The section is dark (`--ink`), the frames sit in a paper border.

/** Which approved step goes with which clip: indexes into COPY.how.steps (scan, order, kitchen, serve, bill). */
const FACES = [
  { clip: 'a44_clip_t2', step: 0, alt: 'Maalik purana menu card ulta rakhta hai aur table par QR ka tent card khada karta hai' },
  { clip: 'a45_clip_p06', step: 2, alt: 'Cook kitchen mein order ki parchi padhta hai aur uljhan se dekhta hai' },
  { clip: 'a46_clip_serve', step: 3, alt: 'Waiter thali table par rakhta hai aur khaali tray kamar ke paas pakadta hai' },
] as const;

const HEADING = 'Ek order, teen log';

export function Faces() {
  return (
    <section id="faces" className={styles.faces} aria-labelledby="faces-title" data-testid="faces">
      <div className={`${layout.wrap} ${styles.grid}`}>
        <header className={styles.head}>
          <h2 id="faces-title" className={`t-headline ${wordMotion.scroll} ${styles.title}`}>
            <Words text={HEADING} />
          </h2>
        </header>

        <ul className={styles.list} data-testid="faces-list">
          {FACES.map(({ clip, step, alt }, index) => {
            const { label, line } = COPY.how.steps[step];
            return (
              <li key={clip} className={`${styles.item} rise`} style={{ '--rise-i': index } as React.CSSProperties} data-testid="faces-item">
                <figure className={styles.figure}>
                  <div className={styles.frame}>
                    <Clip clip={getClip(clip)} name={clip} alt={alt} className={styles.clip} />
                  </div>
                  <figcaption className={styles.caption}>
                    <span className={`t-chip ${styles.label}`}>{label}</span>
                    <span className={`t-body ${styles.line}`}>{line}</span>
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
