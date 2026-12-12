import { COPY } from '@/site/copy/hinglish';
import { getClip } from '@/site/art/manifest';
import { SoundToggle } from '@/site/art/SoundToggle';
import { Words, wordMotion } from './Words';
import { FacesStage, type FacesItem } from './FacesStage';
import styles from './faces.module.css';

// "Ek order, teen log" (D-35, D-36): the owner's three face-led clips, one per step of the order, as a dark band right after the pinned story. The server shell: it reads the
// manifest, builds the heading and the three cards (clip, caption, control name) and hands them to <FacesStage> (FacesStage.tsx), which decides what plays and moves.
//   Scan     the owner puts the table's QR tent card on the table        (A44, T-2)
//   Kitchen  the cook reads the order slip and is puzzled by it          (A45, P-06)
//   Serve    the waiter sets the plate on the table, the tray at his hip (A46)
// The captions are the approved chapter labels and lines (COPY.how.steps). New words (they wait for the owner's nod): the heading, the three alt texts and the three control
// names ("Scan clip chalao", "Kitchen clip chalao", "Serve clip chalao": what a laptop visitor's screen reader hears on the card that brings a clip to the middle).
//
// Laptop and tablet (from 768 px): a carousel, the playing clip in the middle and bigger, the other two beside it on their posters; it turns by itself clip after clip, once.
// Phone: a pinned stage, the page's own scroll moves the strip from clip to clip, then the page goes on. Without script, in Halka mode, under reduced motion and without
// IntersectionObserver: three posters side by side (a sideways row with snap on a phone), nothing plays, nothing moves. The section is dark (`--ink`), the frames sit in a paper border.

/** Which approved step goes with which clip: indexes into COPY.how.steps (scan, order, kitchen, serve, bill). */
const FACES = [
  { clip: 'a44_clip_t2', step: 0, alt: 'Maalik purana menu card ulta rakhta hai aur table par QR ka tent card khada karta hai' },
  { clip: 'a45_clip_p06', step: 2, alt: 'Cook kitchen mein order ki parchi padhta hai aur uljhan se dekhta hai' },
  { clip: 'a46_clip_serve', step: 3, alt: 'Waiter thali table par rakhta hai aur khaali tray kamar ke paas pakadta hai' },
] as const;

const HEADING = 'Ek order, teen log';

export function Faces() {
  const items: FacesItem[] = FACES.map(({ clip, step, alt }) => {
    const { label, line } = COPY.how.steps[step];
    return { name: clip, clip: getClip(clip), alt, label, line, control: `${label} clip chalao` };
  });
  return (
    <section id="faces" className={styles.faces} aria-labelledby="faces-title" data-testid="faces">
      <FacesStage
        items={items}
        head={
          <header className={styles.head}>
            <h1 id="faces-title" className={`t-headline ${wordMotion.scroll} ${styles.title}`}>
              <Words text={HEADING} />
            </h1>
            <SoundToggle className={styles.sound} />
          </header>
        }
      />
    </section>
  );
}
