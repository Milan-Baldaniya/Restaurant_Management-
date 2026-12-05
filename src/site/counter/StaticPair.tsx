import { AiLine, Back, CounterCopy, Plate, Tally, Wall } from './CounterParts';
import { OBJECT_NOTES } from './copy';
import styles from './counter.module.css';

// The static tier of "Counter saaf": what a visitor gets with "Halka mode", with prefers-reduced-motion and with `html[data-motion='static']`.
// No scroll handler, no pin, no transition: the full counter and the cleared counter next to each other (on a narrow phone, one above the other),
// one DOM caption per object, the tally "1 - 2 - 3" with its fourth slot still empty, the status strip and every approved line as plain text.
// It has no state and no effect of its own, so it renders the same on the server.

export function StaticPair() {
  return (
    <div className={`${styles.palette} ${styles.staticPair}`} data-testid="static-pair">
      <div className={styles.pair}>
        <figure className={styles.figure} data-testid="static-full">
          <div className={styles.frame}>
            <Wall cool />
            <Back mode="full" />
            <Plate mode="full" labelled={false} />
          </div>
          <figcaption className={styles.figcap} lang="en">
            <span>Full counter (the Problems)</span>
            <ul className={styles.captions} role="list">
              {OBJECT_NOTES.map((note) => (
                <li key={note.id} className={styles.caption} data-testid="static-caption" data-caption-for={note.id}>
                  {note.caption}
                </li>
              ))}
            </ul>
          </figcaption>
        </figure>

        <figure className={styles.figure} data-testid="static-cleared">
          <div className={styles.frame}>
            <Wall cool={false} />
            <Back mode="cleared" />
            <Plate mode="cleared" labelled={false} />
          </div>
          <figcaption className={styles.figcap} lang="en">
            <span>Cleared counter (only the blank tent card is left, the room is as full as before)</span>
          </figcaption>
        </figure>
      </div>

      <div className={styles.staticTally}>
        <Tally on={3} slot4 />
      </div>
      <CounterCopy statusLit={5} />
      <AiLine />
    </div>
  );
}
