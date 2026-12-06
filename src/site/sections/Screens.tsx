import type { ReactNode } from 'react';
import { Guide } from '@/site/guide/Guide';
import { EditorFrame, GuestFrame, KitchenFrame, OrdersFrame, PosFrame } from './ScreenFrames';
import { ScreenTabs, type ScreenPanel } from './ScreenTabs';
import { SCREEN_LIST, SCREENS_HEADING, SCREENS_LEAD, SCREENS_SAMPLE, type ScreenId, type ScreenMeta } from './screensCopy';
import { Words, wordMotion } from './Words';
import layout from './layout.module.css';
import styles from './screens.module.css';

// The "Screens" section, id="screens" (the owner's brief: RasoiDesk-like tabs "Features / Screens / Pre-booking / FAQ", and "the first build looks too simple"): the
// product's five screens, one visible at a time under a tab row: Guest ka phone, Menu editor, Orders, Kitchen, POS counter (the staff's order and bill screen, D-34: a
// product promise that must be true by launch). Each tab carries its plan (Free or Pro) as a chip, in words, beside its label. HONEST product UI (graphic-language GL1, market-teardown 3 item 4): the screens are drawn as paper-and-ink DOM from the product's own words
// and fields, shortened, with SAMPLE data and a caption that says so ("Sirf samjhane ke liye: sample data"); never a screenshot, never a phone mock-up with a bezel,
// never the Material 3 look, never a number that is not sample data.
//
// This file is the server shell (the heading, the lead, the caption, the frames). ScreenFrames.tsx draws the five screens; ScreenTabs.tsx (a client component) owns the tab
// behaviour, the panel motion and the callout line. With no JavaScript, in Halka mode and under reduced motion all five panels are stacked, each under its own h3, and
// nothing moves.
//
// Layout (D-30): the <section> is its own colour block (the saffron tint, edge to edge); the heading block is left-aligned like the other sections and the figure under it is ONE
// centred column (tab row, plate with the screen and its sentence, caption), the same width at every viewport. The grid is in screens.module.css.
//
// Words: the heading, the lead, the tab labels, the one line per screen and the sample caption are all NEW (src/site/sections/screensCopy.ts); the product's own labels
// are English, as the product shows them. Test ids: screens, screen-tablist, screen-tab (data-screen = guest | editor | orders | kitchen | pos), screen-panel, screen-callout.

const FRAME: Readonly<Record<ScreenId, (title: string) => ReactNode>> = {
  Guest: (title) => <GuestFrame title={title} />,
  Editor: (title) => <EditorFrame title={title} />,
  Orders: (title) => <OrdersFrame title={title} />,
  Kitchen: (title) => <KitchenFrame title={title} />,
  Pos: (title) => <PosFrame title={title} />,
};

const toPanel = (screen: ScreenMeta): ScreenPanel => ({ ...screen, frame: FRAME[screen.id](screen.label) });

export function Screens() {
  return (
    <section id="screens" className={styles.screens} aria-labelledby="screens-title" data-testid="screens">
      <div className={`${layout.wrap} ${styles.grid}`}>
        <header className={`${layout.head} ${styles.head}`}>
          <h2 id="screens-title" className={`t-headline ${wordMotion.scroll} ${styles.title}`}>
            <Words text={SCREENS_HEADING} />
          </h2>
          <p className={`t-lead ${styles.lead}`}>{SCREENS_LEAD}</p>
          <Guide pose="tablet" fade className={styles.guide} sizes="280px" />
        </header>

        <div className={`${styles.figure} rise`}>
          <ScreenTabs panels={SCREEN_LIST.map(toPanel)} />
          <p className={`t-small ${styles.sample}`}>{SCREENS_SAMPLE}</p>
        </div>
      </div>
    </section>
  );
}
