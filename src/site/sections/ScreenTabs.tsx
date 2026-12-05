'use client';

import * as React from 'react';
import type { Plan } from '@/site/copy/hinglish';
import { Jelly } from '@/site/motion/Jelly';
import { isStaticTier, subscribeMotion } from '@/site/shell/motionMode';
import { Chip } from './Chip';
import { SCREENS_TABLIST_LABEL, type ScreenId } from './screensCopy';
import styles from './screens.module.css';

// The tab shell of the "Screens" section (id="screens"): the tablist, the four panels and the hairline that points from a screen's one line to the thing it is about.
//
// TWO MODES, decided here and written on the root as data-tabs (true = tabs, false = stack) (screens.module.css explains the CSS side):
//   stack  the first paint, no JavaScript, Halka mode (html[data-motion='static'], which the phone's reduced-motion setting also sets): the tab row is hidden and all
//          four panels are in the page one under the other, each under its own h3, as role="group" regions. Nothing is hidden, nothing moves. The server HTML is this.
//   tabs   after hydration, in the full motion tier: role="tablist", one role="tabpanel" visible at a time. The tab pattern of the WAI-ARIA Authoring Practices:
//          aria-selected / aria-controls, a roving tabindex (only the selected tab is a tab stop), Left and Right, Home and End move AND activate (the panels are
//          already in the page, so activation is free), Up and Down are left to the page. Nothing auto-plays: a panel changes only when the visitor says so.
//
// The leader (the callout line): its end points are MEASURED from the real layout (offset boxes, which ignore the transforms of the running animations), so it hits the
// element marked data-callout-target at every width: the dot sits on the target's right edge, the line steps out past the frame, down, and ends beside the sentence
// (from 768 px next to the phone) or as a rule above it. It is decoration over real text; without JavaScript, in the static tier or if the measure fails there is a short
// ink rule above the sentence instead (CSS) and nothing is lost.
//
// Jelly is only on the four tabs (press and hover; Jelly itself ignores hover on touch). The press haptic is the lightest one, `tick`, with the wobble as its visual
// twin; it is NOT one of the seven events of the haptic map in design-system-site.md 6.7 and is flagged for the owner in the build report.
//
// Ids are capitalised on purpose: `npm run icons:check` reads every quoted all-lowercase word as a possible Material icon name.

export interface ScreenPanel {
  id: ScreenId;
  label: string;
  plan: Plan;
  callout: string;
  /** The drawn screen (a server-rendered frame from ScreenFrames.tsx). */
  frame: React.ReactNode;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Leader {
  w: number;
  h: number;
  d: string;
  x: number;
  y: number;
}

/** Where `el` sits inside `root`, from layout offsets (not from getBoundingClientRect: a running slide or stagger would shift that by a few pixels). */
function within(el: HTMLElement, root: HTMLElement): Box | null {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    const parent = node.offsetParent as HTMLElement | null;
    if (parent && parent !== root) {
      x += parent.clientLeft;
      y += parent.clientTop;
    }
    node = parent;
  }
  return node === root ? { x, y, w: el.offsetWidth, h: el.offsetHeight } : null;
}

/** The leader for the visible panel: from the target's right edge, out past the frame, along to the sentence. Straight lines and right angles only. */
function measureLeader(stage: HTMLElement): Leader | null {
  const panel = stage.querySelector<HTMLElement>('[data-active="true"]');
  const target = panel?.querySelector<HTMLElement>('[data-callout-target]');
  const frame = panel?.querySelector<HTMLElement>('[data-callout-frame]');
  const text = panel?.querySelector<HTMLElement>('[data-callout-text]');
  if (!target || !frame || !text) return null;
  const t = within(target, stage);
  const f = within(frame, stage);
  const c = within(text, stage);
  if (!t || !f || !c || f.w === 0 || c.w === 0) return null;
  const beside = c.x >= f.x + f.w;
  const from = { x: t.x + t.w, y: t.y + t.h / 2 };
  const edge = f.x + f.w + (beside ? 20 : 10);
  const to = beside ? { x: c.x - 8, y: c.y + 14 } : { x: c.x, y: c.y - 10 };
  return { w: stage.offsetWidth, h: stage.offsetHeight, d: `M${from.x} ${from.y}H${edge}V${to.y}H${to.x}`, x: from.x, y: from.y };
}

const sameLeader = (a: Leader | null, b: Leader | null) => (a === null || b === null ? a === b : a.d === b.d && a.w === b.w && a.h === b.h);

export function ScreenTabs({ panels }: { panels: readonly ScreenPanel[] }) {
  const [selected, setSelected] = React.useState(0);
  const [ready, setReady] = React.useState(false);
  const [inView, setInView] = React.useState(false);
  const [changed, setChanged] = React.useState(false);
  const [dir, setDir] = React.useState(1);
  const [leader, setLeader] = React.useState<Leader | null>(null);
  // Halka mode (and the phone's reduced-motion setting, which sets it) is the designed static tier: all four panels stacked, no tabs. The server and the first client
  // render both say "not static", so there is no hydration mismatch.
  const staticTier = React.useSyncExternalStore(subscribeMotion, isStaticTier, () => false);
  const tabsMode = ready && !staticTier;
  const stageRef = React.useRef<HTMLDivElement>(null);
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  React.useEffect(() => {
    setReady(true);
  }, []);

  // The first panel plays its intro when the stage first comes into view, not at load off-screen. After 10 s everything shows anyway (the observer may never fire).
  React.useEffect(() => {
    if (!tabsMode || inView) return;
    const stage = stageRef.current;
    if (!stage || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(stage);
    const safety = window.setTimeout(() => setInView(true), 10000);
    return () => {
      observer.disconnect();
      window.clearTimeout(safety);
    };
  }, [tabsMode, inView]);

  // Measure the leader for the visible panel, again whenever the stage changes size (a resize, a font arriving, another panel).
  React.useEffect(() => {
    const stage = stageRef.current;
    if (!tabsMode || !stage) {
      setLeader(null);
      return;
    }
    let alive = true;
    const run = () => {
      if (!alive) return;
      const next = measureLeader(stage);
      setLeader((previous) => (sameLeader(previous, next) ? previous : next));
    };
    run();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(run);
    observer?.observe(stage);
    void document.fonts?.ready.then(run);
    return () => {
      alive = false;
      observer?.disconnect();
    };
  }, [tabsMode, selected]);

  const choose = (index: number, focus: boolean) => {
    if (index !== selected) {
      setDir(index > selected ? 1 : -1);
      setChanged(true);
      setSelected(index);
    }
    const tab = tabRefs.current[index];
    if (focus) tab?.focus();
    tab?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const last = panels.length - 1;
    let next: number;
    if (event.key === 'ArrowRight') next = selected === last ? 0 : selected + 1;
    else if (event.key === 'ArrowLeft') next = selected === 0 ? last : selected - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else return;
    event.preventDefault();
    choose(next, true);
  };

  return (
    <div
      className={styles.root}
      data-tabs={tabsMode ? 'true' : 'false'}
      data-inview={inView ? 'true' : 'false'}
      data-changed={changed ? 'true' : 'false'}
      style={{ '--dx': `${dir * 16}px` } as React.CSSProperties}
    >
      <div role="tablist" aria-label={SCREENS_TABLIST_LABEL} className={styles.tablist} hidden={!tabsMode} onKeyDown={onKeyDown} data-testid="screen-tablist">
        {panels.map((panel, index) => {
          const active = index === selected;
          return (
            <Jelly key={panel.id} className={styles.tabSlot} haptic="tick">
              <button
                type="button"
                role="tab"
                id={`screens-tab-${panel.id}`}
                aria-selected={active}
                aria-controls={`screens-panel-${panel.id}`}
                tabIndex={active ? 0 : -1}
                className={styles.tab}
                data-testid="screen-tab"
                data-screen={panel.id.toLowerCase()}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                onClick={() => choose(index, false)}
              >
                <span>{panel.label}</span>
                <Chip plan={panel.plan} />
              </button>
            </Jelly>
          );
        })}
      </div>

      <div className={styles.stage} ref={stageRef}>
        {panels.map((panel, index) => {
          const active = index === selected;
          const headId = `screens-head-${panel.id}`;
          const mode = tabsMode
            ? { role: 'tabpanel', 'aria-labelledby': `screens-tab-${panel.id}`, tabIndex: 0, hidden: !active, 'data-active': active ? 'true' : 'false' }
            : { role: 'group', 'aria-labelledby': headId };
          return (
            <div key={panel.id} id={`screens-panel-${panel.id}`} className={styles.panel} data-testid="screen-panel" data-screen={panel.id.toLowerCase()} {...mode}>
              <div className={styles.panelHead}>
                <h3 id={headId} className={`t-title ${styles.h3}`}>
                  {panel.label}
                </h3>
                {tabsMode ? null : <Chip plan={panel.plan} />}
              </div>
              {panel.frame}
              <p className={styles.callout} data-callout-text="" data-testid="screen-callout">
                {panel.callout}
              </p>
            </div>
          );
        })}
        {tabsMode && leader ? (
          <svg key={selected} className={styles.leaderSvg} width={leader.w} height={leader.h} aria-hidden="true" focusable="false">
            <path className={styles.leader} d={leader.d} pathLength={1} />
            <circle className={styles.dot} cx={leader.x} cy={leader.y} r={4} />
          </svg>
        ) : null}
      </div>
    </div>
  );
}
