// The story of the home page ("/": S2 Problems, S3 Solution, S4 How it works as one scroll-driven "Counter saaf" stage, src/site/story), adapted from the
// spike's spec (lab-counter.spec.ts). It runs on the mobile and the laptop projects only (the tablet is skipped on purpose). It checks what the owner will
// judge on his phone and what the shell depends on: one tall track with a pinned stage driven by the native scroll position, the five invisible chapter
// sentinels the order tracker reads, Table 7's three calls and the empty fourth slot, the five props leaving in order, the blank tent card landing, the
// static sequence for "Halka mode" and for prefers-reduced-motion, plain flowing text without the script, and nothing ever scrolling sideways.
//
// The page is scrolled by native scrolling to a chosen progress p (0 = the track's top at the top of the screen, 1 = the pinned stage lets go). The
// thresholds come from the story's own timeline (src/site/story/timeline.ts) so the checks follow it; the approved lines come from COPY, and the headlines
// are written out again here on purpose, so that a changed word fails. The server is never reached: /api/leads is answered by the test.
import { test, expect, type Locator, type Page } from '@playwright/test';
import { COPY } from '../../src/site/copy/hinglish';
import { AT, CHAPTER_RANGES, OBJ, TRACK_SVH } from '../../src/site/story/timeline';
import { expectNoHorizontalOverflow, settle, watchErrors } from './helpers/app';

const TRACK = '[data-testid="counter-track"]';
const STAGE = '[data-testid="counter-stage"]';
const HEADLINES = ['Roz ki wahi dikkatein', 'Pehle yeh tha. Ab yeh hai', 'Table 7 ka ek order, QR se bill tak'];
// NEW (waits for the owner's nod): the caption of the empty fourth slot.
const SLOT4_CAPTION = 'Chauthi call kabhi nahi aati: order ka status guest ke phone par dikhta hai';
const OBJECT_IDS = ['menuCard', 'redOnion', 'servingTray', 'slipSpike', 'serviceBell'] as const;
const CHAPTER_KEYS = COPY.how.steps.map((step) => step.key);
// What leaves, in this order, and when (the p of each leaving).
const LEAVES: readonly number[] = [AT.row[0], AT.row[1], AT.trayOut, AT.slipsOut, AT.bellOut];

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name === 'tablet', 'the story is checked on the phone and the laptop only');
});

/** The page asks for a lead token when the browser is idle: answer it here, so that nothing reaches the server and no lead can be saved. */
async function mockLeads(page: Page) {
  await page.route('**/api/leads', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ token: `${Date.now() - 600_000}.x` }) }),
  );
}

/** Opens the home page and waits until the pinned stage has painted its first scroll state. */
async function openHome(page: Page, path = '/') {
  await mockLeads(page);
  await page.goto(path);
  await settle(page);
  await expect(page.locator(TRACK)).toHaveAttribute('data-enhanced', 'true');
  await expect(page.locator(TRACK)).toHaveAttribute('data-ready', 'true');
}

/**
 * Scrolls the page natively to progress `p` of the tall track and waits for two frames, so the stage has answered. The scroll is `instant`: the site's
 * full tier sets `scroll-behavior: smooth` on <html> (anchor jumps), which would turn a plain scrollTo into an animation that has not arrived yet when the
 * test looks.
 */
async function scrollToP(page: Page, p: number) {
  await page.evaluate((target) => {
    const track = document.querySelector<HTMLElement>('[data-testid="counter-track"]');
    const stage = document.querySelector<HTMLElement>('[data-testid="counter-stage"]');
    if (!track || !stage) throw new Error('the story stage is not on the page');
    const top = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ left: 0, top: top + target * (track.offsetHeight - stage.offsetHeight), behavior: 'instant' });
  }, p);
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
}

const computed = (el: Locator, property: 'opacity' | 'visibility') => el.evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), property);
const objectAt = (page: Page, id: string) => page.locator(`${STAGE} [data-object="${id}"]`);

test.describe('Home story', () => {
  test('is one tall track with a pinned stage, five chapter sentinels in order, a start mark and five anchors', async ({ page }) => {
    const errors = watchErrors(page);
    await openHome(page);
    await expect(page.locator(TRACK)).toHaveCount(1);
    await expect(page.locator(STAGE)).toHaveCount(1);
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi-Latn');

    // The track is about 4.2 screens tall (the owner: "5 scroll me hi ho jaye" D-40, then 20% less D-41): 3.2 of pinned scroll. Never under 3.5, never over 5.5.
    const screens = await page.evaluate(() => {
      const track = document.querySelector<HTMLElement>('[data-testid="counter-track"]');
      return track ? track.offsetHeight / window.innerHeight : 0;
    });
    expect(screens).toBeGreaterThan(3.5);
    expect(screens).toBeLessThan(5.5);
    expect(Math.abs(screens - TRACK_SVH), 'the track is TRACK_SVH screens tall').toBeLessThan(0.05);

    // The order tracker's geometry: five [data-chapter] sentinels in the order of the approved chapters, one start mark, five anchors.
    const sentinels = page.locator('[data-chapter]');
    await expect(sentinels).toHaveCount(5);
    expect(await sentinels.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-chapter')))).toEqual(CHAPTER_KEYS);
    await expect(page.locator('[data-tracker-start]')).toHaveCount(1);
    for (const key of CHAPTER_KEYS) await expect(page.locator(`#${key}`)).toHaveCount(1);
    const geometry = await page.evaluate(() => {
      const track = document.querySelector<HTMLElement>('[data-testid="counter-track"]');
      const stage = document.querySelector<HTMLElement>('[data-testid="counter-stage"]');
      if (!track || !stage) return null;
      const origin = track.getBoundingClientRect().top + window.scrollY;
      const doc = (el: Element) => el.getBoundingClientRect().top + window.scrollY - origin;
      return {
        travel: track.offsetHeight - stage.offsetHeight,
        screen: window.innerHeight,
        trackHeight: track.offsetHeight,
        tops: Array.from(document.querySelectorAll('[data-chapter]')).map((el) => doc(el)),
        bottoms: Array.from(document.querySelectorAll('[data-chapter]')).map((el) => doc(el) + el.getBoundingClientRect().height),
        anchors: ['scan', 'order', 'kitchen', 'serve', 'bill'].map((key) => doc(document.getElementById(key) as Element)),
        start: doc(document.querySelector('[data-tracker-start]') as Element),
        pad: Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0,
      };
    });
    if (!geometry) throw new Error('the track must have a geometry');
    const { travel, screen } = geometry;
    // Sentinel k is band-correct: its top is the chapter's start plus 45 % of the screen; they follow one another and the last one ends with the track.
    geometry.tops.forEach((top, i) => {
      expect(Math.abs(top - (AT.chapter[i] * travel + 0.45 * screen)), `sentinel ${i + 1} top`).toBeLessThan(6);
      if (i > 0) expect(top, 'in order').toBeGreaterThan(geometry.tops[i - 1]);
    });
    expect(Math.abs(geometry.bottoms[4] - geometry.trackHeight), 'the last sentinel ends with the track').toBeLessThan(6);
    // An anchor puts the page at its chapter: its top is the shell's scroll padding below the chapter's start (the bars' height plus 16 px: 68 px on a phone, 133 px
    // from 768 px where the tracker's strip sits under the bar), plus 2.
    expect(geometry.pad, 'the scroll padding clears the bars').toBeGreaterThan(60);
    geometry.anchors.forEach((top, i) => expect(Math.abs(top - (AT.chapter[i] * travel + geometry.pad + 2)), `anchor ${i + 1}`).toBeLessThan(6));
    expect(Math.abs(geometry.start - (AT.how * travel + 0.8 * screen)), 'the start mark').toBeLessThan(6);

    // The stage is pinned and fits its screen from the first scene to the last, and the page never scrolls sideways.
    for (const p of [0, 0.2, 0.34, 0.5, 0.7, 0.9, 1]) {
      await scrollToP(page, p);
      await expectNoHorizontalOverflow(page);
      const fit = await page.evaluate(() => {
        const stage = document.querySelector<HTMLElement>('[data-testid="counter-stage"]');
        const copy = document.querySelector<HTMLElement>('[data-testid="counter-copy"]');
        const frame = document.querySelector<HTMLElement>('[data-testid="counter-frame"]');
        if (!stage || !copy || !frame) return null;
        const box = stage.getBoundingClientRect();
        const words = copy.getBoundingClientRect();
        return {
          top: Math.round(box.top),
          height: Math.round(box.height),
          clipped: stage.scrollHeight - stage.clientHeight,
          wordsBottom: Math.round(words.bottom),
          frameHeight: Math.round(frame.getBoundingClientRect().height),
          frameRatio: frame.getBoundingClientRect().width / frame.getBoundingClientRect().height,
          sideways: copy.scrollWidth - copy.clientWidth,
          viewport: window.innerHeight,
        };
      });
      expect(fit, `the stage exists at p=${p}`).not.toBeNull();
      if (!fit) continue;
      expect(Math.abs(fit.top), `the stage is pinned at p=${p}`).toBeLessThanOrEqual(1);
      expect(fit.height, `the stage is one screen tall at p=${p}`).toBe(fit.viewport);
      // A few px of invisible overflow inside the clipped stage is not a defect (375x812 measured 4 px with nothing visible past the edge); more would be.
      expect(fit.clipped, `nothing of the stage is clipped at p=${p}`).toBeLessThanOrEqual(6);
      expect(fit.wordsBottom, `the words end on the screen at p=${p}`).toBeLessThanOrEqual(fit.viewport + 1);
      expect(fit.frameHeight, `the picture window keeps a real height at p=${p}`).toBeGreaterThan(160);
      // The window is a true 9:16 frame: the 9:16 pictures and clips show whole, never cropped by a 4:5 window (the owner, 2026-12-06).
      expect(Math.abs(fit.frameRatio - 9 / 16), `the picture window is 9:16 at p=${p}`).toBeLessThan(0.004);
      expect(fit.sideways, `the words do not overflow sideways at p=${p}`).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });

  test("the shell's order tracker follows the five chapters of the pinned story, and its links land on them", async ({ page }) => {
    await openHome(page);
    // The tracker has two instances (the bar's rail from 768 px, the phone's dock); the stylesheet shows one.
    const link = (key: string) => page.locator(`[data-testid^="tracker-"][data-testid$="-${key}"]:visible`);

    // Before S4 the tracker is not on screen; from the start of S4 on it is, and the chapter the stage shows is the current one.
    await scrollToP(page, AT.how - 0.04);
    await expect(link(CHAPTER_KEYS[0])).toHaveCount(0);
    for (let k = 0; k < CHAPTER_KEYS.length; k += 1) {
      const range = CHAPTER_RANGES[k];
      await scrollToP(page, range.from + 0.5 * (range.to - range.from));
      await expect(link(CHAPTER_KEYS[k]), `${CHAPTER_KEYS[k]} is current while the stage shows it`).toHaveAttribute('aria-current', 'step');
      for (let other = 0; other < CHAPTER_KEYS.length; other += 1) {
        if (other === k) continue;
        await expect(link(CHAPTER_KEYS[other])).toHaveAttribute('data-state', other < k ? 'done' : 'todo');
      }
      await expect(page.locator(`${STAGE} [data-chapter-block="${k}"]`)).toHaveAttribute('data-active', 'true');
    }

    // A tracker link jumps to its anchor: the page stops at the chapter's first pixel, so the stage shows that chapter.
    await scrollToP(page, 1);
    await link('serve').click();
    await expect(page.locator(`${STAGE} [data-chapter-block="3"]`)).toHaveAttribute('data-active', 'true');
    await expect(link('serve')).toHaveAttribute('aria-current', 'step');
  });

  test("Table 7's three calls pop in one by one, each a beat sooner, and the empty fourth slot says why", async ({ page }) => {
    await openHome(page);
    const marks = page.locator(`${STAGE} [data-testid="tally-mark"]`);
    const popped = page.locator(`${STAGE} [data-testid="tally-mark"][data-on="true"]`);
    const slot = page.getByTestId('tally-slot-4');
    const caption = page.getByTestId('slot4-caption');

    await expect(marks).toHaveCount(3);
    await expect(page.locator(`${STAGE} [data-testid="tally-num"]`)).toHaveText(['1', '2', '3']);
    await expect(slot).toHaveCount(1);
    await expect(popped).toHaveCount(0);
    await expect(marks.first()).toBeHidden();

    // "Each a beat sooner": the gap between call 1 and 2 is longer than the gap between 2 and 3.
    expect(AT.call[1] - AT.call[0]).toBeGreaterThan(AT.call[2] - AT.call[1]);

    for (let n = 1; n <= 3; n += 1) {
      await scrollToP(page, AT.call[n - 1] + 0.004);
      await expect(popped, `${n} call(s) after the ${n}th`).toHaveCount(n);
      await expect(marks.nth(n - 1)).toBeVisible();
      if (n < 3) await expect(marks.nth(n)).toHaveAttribute('data-on', 'false');
    }
    // Before Serve the fourth slot is not on show (and its caption neither).
    await scrollToP(page, AT.slot4 - 0.02);
    await expect(popped).toHaveCount(3);
    await expect(slot).toBeHidden();
    await expect(caption).toBeHidden();

    // After Serve: still three marks; the fourth slot is on show, empty, and says why in the owner's own words.
    await scrollToP(page, 1);
    await expect(marks).toHaveCount(3);
    await expect(popped).toHaveCount(3);
    await expect(slot).toBeVisible();
    await expect(slot).toBeEmpty();
    await expect(slot).toHaveAttribute('data-on', 'false');
    await expect(slot).toHaveAttribute('data-empty', 'true');
    await expect(caption).toBeVisible();
    await expect(caption).toHaveText(SLOT4_CAPTION);

    // The five blank status blocks light one by one while the fourth call fails to come: the last lit one is current, the earlier ones are done.
    const blocks = page.locator(`${STAGE} [data-testid="status-block"]`);
    await expect(blocks).toHaveCount(5);
    await scrollToP(page, AT.status[2] + 0.002);
    await expect(page.locator(`${STAGE} [data-testid="status-block"][data-lit="true"]`)).toHaveCount(3);
    await expect(blocks.nth(2)).toHaveAttribute('data-state', 'current');
    await expect(blocks.nth(1)).toHaveAttribute('data-state', 'done');
    await scrollToP(page, AT.status[0] - 0.01);
    await expect(page.locator(`${STAGE} [data-testid="status-block"][data-lit="true"]`)).toHaveCount(0);

    // Scrolled back to the top, the marks are gone again.
    await scrollToP(page, 0);
    await expect(popped).toHaveCount(0);
  });

  test('the five props leave one by one in the order of the rows and chapters, the tent card lands and the counter ends cleared', async ({ page }) => {
    await openHome(page);
    const objects = page.locator(`${STAGE} [data-object]`);
    await expect(objects).toHaveCount(5);
    expect(await objects.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-object')))).toEqual([...OBJECT_IDS]);

    // The pile builds: the menu card and the onion arrive first, the slips, the tray and the bell with their lines.
    await scrollToP(page, 0);
    await expect(page.locator(`${STAGE} [data-object][data-on="true"]`)).toHaveCount(0);
    await scrollToP(page, AT.cardOnion + 0.005);
    await expect(objectAt(page, 'menuCard')).toHaveAttribute('data-on', 'true');
    await expect(objectAt(page, 'redOnion')).toHaveAttribute('data-on', 'true');
    await expect(objectAt(page, 'serviceBell')).toHaveAttribute('data-on', 'false');
    await scrollToP(page, AT.limitIn - 0.01);
    await expect(page.locator(`${STAGE} [data-object][data-on="true"]`)).toHaveCount(5);
    await expect(page.locator(`${STAGE} [data-object][data-gone="false"]`)).toHaveCount(5);

    // The blank tent card lands (the macro cut-in, with the one hero jelly) and is gone from the screen again at the relief face.
    const tent = page.getByTestId('tent-card');
    await expect(tent).toHaveCount(1);
    await expect(tent).toBeHidden();
    await scrollToP(page, AT.macro - 0.02);
    await expect(tent).toBeHidden();
    await page.waitForTimeout(450); // a visitor who does not fling: the landing is not skipped
    await scrollToP(page, AT.macro + 0.01);
    await expect(tent).toBeVisible();
    await expect(tent).toHaveAttribute('data-on', 'true');
    await expect.poll(() => page.evaluate(() => document.querySelector('[data-landing]')?.getAnimations().length ?? 0), { message: 'the hero jelly is playing' }).toBeGreaterThan(0);
    await scrollToP(page, AT.glow + 0.01);
    await expect(page.locator('[data-glow]')).toHaveAttribute('data-on', 'true');
    await scrollToP(page, AT.relief + 0.01);
    await expect(tent).toBeHidden();
    await scrollToP(page, AT.macro - 0.02);
    await expect(page.locator('[data-glow]')).toHaveAttribute('data-on', 'false');

    // One prop leaves at each Pehle -> Ab row and chapter, in order: Free first (card, onion), then Pro (tray, slips, bell).
    for (let leave = 0; leave < OBJECT_IDS.length; leave += 1) {
      await scrollToP(page, LEAVES[leave] + 0.008);
      for (let i = 0; i < OBJECT_IDS.length; i += 1) {
        await expect(objectAt(page, OBJECT_IDS[i]), `${OBJECT_IDS[i]} after leaving ${leave + 1}`).toHaveAttribute('data-gone', i <= leave ? 'true' : 'false');
      }
    }
    // The first row is on show with its chip, and its card has the words.
    await scrollToP(page, AT.row[0] + 0.008);
    const row = page.locator(`${STAGE} [data-row="0"]`);
    await expect(row).toHaveAttribute('data-active', 'true');
    await expect(row).toBeVisible();
    await expect(row.getByTestId('plan-chip')).toHaveText(COPY.solution.rows[0].plan);
    await expect(row.getByText(COPY.solution.rows[0].after, { exact: true })).toBeVisible();

    // A gone prop has slid away and faded out with a plain 200 ms CSS transition: no jelly, no animation of its own.
    await scrollToP(page, AT.bellOut + 0.01);
    const card = objectAt(page, 'menuCard');
    await expect.poll(() => computed(card, 'opacity')).toBe('0');
    await expect(card).toBeHidden();
    expect(await card.evaluate((node) => getComputedStyle(node).transitionDuration)).toContain('0.2s');
    expect(await card.evaluate((node) => node.getAnimations().filter((a) => a.constructor.name === 'Animation').length)).toBe(0);

    // At the end of the story the counter is cleared: the five props and the phone are gone, the lit tent card stays, and the room (the plate) is still there.
    await scrollToP(page, 1);
    await expect(page.locator(`${STAGE} [data-object][data-gone="true"]`)).toHaveCount(5);
    const phone = page.locator(`${STAGE} [data-patch="${OBJ.phone}"]`);
    const lit = page.locator(`${STAGE} [data-patch="${OBJ.tentCard}"]`);
    await expect(phone).toHaveAttribute('data-gone', 'true');
    await expect(lit).toHaveAttribute('data-on', 'true');
    await expect(lit).toHaveAttribute('data-gone', 'false');
    await expect(lit).toBeVisible();
    await expect(page.getByTestId('plate-box')).toBeVisible();

    // The stage is a function of the scroll position alone: back up the page, the props that left are back on the counter.
    await scrollToP(page, AT.row[1] + 0.008);
    await expect(objectAt(page, 'servingTray')).toHaveAttribute('data-gone', 'false');
    await expect(objectAt(page, 'redOnion')).toHaveAttribute('data-gone', 'true');
    await scrollToP(page, 0);
    await expect(page.locator(`${STAGE} [data-object][data-gone="false"]`)).toHaveCount(5);
    // The phone and the lit card are patches too, but not props of the Problems: they carry no data-object.
    await expect(page.locator(`${STAGE} [data-patch]`)).toHaveCount(7);
    await expect(page.locator(`${STAGE} [data-patch="${OBJ.phone}"]`)).toHaveAttribute('data-on', 'false');
  });

  test('the headlines, the lines of the Problems and the five chapters are the approved words, one block on show at a time', async ({ page }) => {
    await openHome(page);
    const copy = page.locator(`${STAGE} [data-testid="counter-copy"]`);
    // Problems: scene by scene.
    await scrollToP(page, 0);
    await expect(copy.getByRole('heading', { level: 2, name: HEADLINES[0] })).toBeVisible();
    const scenes = COPY.problems.cards.flatMap((card) => card.scenes);
    for (let i = 0; i < scenes.length; i += 1) {
      await scrollToP(page, AT.scene[i] + 0.004);
      await expect(copy.getByText(scenes[i], { exact: true })).toBeVisible();
    }
    // Both group titles are in the page as h3 (one on show at a time), and each scene line is one paragraph.
    for (const card of COPY.problems.cards) await expect(copy.locator('h3', { hasText: card.title })).toHaveCount(1);
    // Solution: the headline (the two beats in two weights), then a row at a time.
    await scrollToP(page, AT.solution + 0.01);
    await expect(copy.getByRole('heading', { level: 2, name: HEADLINES[1] })).toBeVisible();
    await expect(copy.getByText(COPY.solution.headline[1], { exact: true })).toHaveCSS('font-weight', '600');
    for (let i = 0; i < COPY.solution.rows.length; i += 1) {
      await scrollToP(page, AT.row[i] + 0.006);
      await expect(copy.getByText(COPY.solution.rows[i].before, { exact: true })).toBeVisible();
      await expect(copy.getByText(COPY.solution.rows[i].after, { exact: true })).toBeVisible();
    }
    // How it works: the lead and a chapter at a time, each with its word (its period kept), its line and its chip.
    for (let i = 0; i < COPY.how.steps.length; i += 1) {
      await scrollToP(page, AT.chapter[i] + 0.008);
      const step = COPY.how.steps[i];
      await expect(copy.getByRole('heading', { level: 2, name: HEADLINES[2] })).toBeVisible();
      await expect(copy.getByRole('heading', { level: 3, name: `${step.label}.` })).toBeVisible();
      await expect(copy.getByText(step.line, { exact: true })).toBeVisible();
      await expect(copy.locator(`[data-chapter-block="${i}"] [data-testid="plan-chip"]`)).toBeVisible();
    }
  });

  test('Halka mode swaps the stage for the static sequence: full counter, counter after the turn, a frame per chapter, nothing running', async ({ page }) => {
    await openHome(page);
    await expect(page.getByTestId('static-pair')).toHaveCount(0);
    await page.evaluate(() => {
      document.documentElement.dataset.motion = 'static';
    });

    const root = page.getByTestId('static-pair');
    await expect(root).toBeVisible();
    await expect(page.locator(STAGE)).toHaveCount(0);
    await expect(page.locator(TRACK)).toHaveCount(0);
    for (const id of ['static-full', 'static-cleared', 'static-end']) await expect(page.getByTestId(id)).toBeVisible();

    // The full counter has all five props; the counter after the turn has lost the card and the onion and shows the lit tent card.
    await expect(page.getByTestId('static-full').locator('[data-object][data-gone="false"]')).toHaveCount(5);
    await expect(page.getByTestId('static-cleared').locator('[data-object]')).toHaveCount(3);
    await expect(page.getByTestId('static-cleared').getByTestId('tent-patch')).toBeVisible();

    // One frame per chapter, each with its id and data-chapter (the order tracker follows them in the flow), its word, its line and its chip.
    const chapters = page.getByTestId('static-chapter');
    await expect(chapters).toHaveCount(5);
    expect(await chapters.evaluateAll((nodes) => nodes.map((node) => [node.id, node.getAttribute('data-chapter')]))).toEqual(CHAPTER_KEYS.map((key) => [key, key]));
    await expect(page.locator('[data-chapter]')).toHaveCount(5);
    await expect(page.locator('[data-tracker-start]')).toHaveCount(1);
    for (const step of COPY.how.steps) {
      await expect(page.getByRole('heading', { level: 3, name: `${step.label}.` })).toBeVisible();
      // The same approved lines are captions of "Ek order, teen log" further down: the story's own copy comes first in the page.
      await expect(page.getByText(step.line, { exact: true }).first()).toBeVisible();
    }

    // Every approved line is plain text on the page: headlines, scenes, the five Pehle -> Ab rows with their chips.
    for (const line of [...HEADLINES.slice(0, 2), ...COPY.problems.cards.flatMap((card) => [card.title, ...card.scenes])]) {
      await expect(root.getByText(line, { exact: true }).first(), line).toBeVisible();
    }
    for (const row of COPY.solution.rows) {
      await expect(root.getByText(row.before, { exact: true })).toBeVisible();
      await expect(root.getByText(row.after, { exact: true })).toBeVisible();
    }
    await expect(root.getByTestId('plan-chip')).toHaveText([...COPY.solution.rows.map((row) => row.plan), 'Free', 'Pro', 'Pro', 'Pro', 'Pro']);

    // The tally 1 - 2 - 3 with its empty fourth slot and the caption, and the five status blocks, are printed in the Serve frame.
    await expect(root.locator('[data-testid="tally-mark"][data-on="true"]')).toHaveCount(3);
    await expect(root.getByTestId('tally-slot-4')).toBeEmpty();
    await expect(root.getByTestId('slot4-caption')).toHaveText(SLOT4_CAPTION);
    await expect(root.getByTestId('slot4-caption')).toBeVisible();
    await expect(root.locator('[data-testid="status-block"][data-lit="true"]')).toHaveCount(5);

    // Nothing in the sequence is animating or can transition.
    const moving = await page.evaluate(() => {
      const scope = document.querySelector('[data-testid="static-pair"]');
      if (!scope) return ['no static root'];
      const running = document
        .getAnimations()
        .filter((animation) => animation.playState === 'running')
        .filter((animation) => animation.effect instanceof KeyframeEffect && animation.effect.target && scope.contains(animation.effect.target))
        .map((animation) => animation.constructor.name);
      const transitions = Array.from(scope.querySelectorAll('*'))
        .filter((node) => getComputedStyle(node).transitionDuration.split(',').some((duration) => parseFloat(duration) > 0))
        .map((node) => `${node.tagName.toLowerCase()}.${String(node.getAttribute('class') ?? '')}`);
      return [...running, ...transitions];
    });
    expect(moving, 'running animations or elements with a transition time').toEqual([]);
    await expectNoHorizontalOverflow(page);

    // Taking the attribute away brings the live stage back.
    await page.evaluate(() => {
      delete document.documentElement.dataset.motion;
    });
    await expect(page.locator(STAGE)).toHaveCount(1);
    await expect(page.getByTestId('static-pair')).toHaveCount(0);
  });

  test('prefers-reduced-motion gives the same static sequence, with no stage and nothing sideways', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mockLeads(page);
    await page.goto('/');
    await settle(page);
    await expect(page.getByTestId('static-pair')).toBeVisible();
    await expect(page.locator(STAGE)).toHaveCount(0);
    await expect(page.getByTestId('static-chapter')).toHaveCount(5);
    await expectNoHorizontalOverflow(page);
  });

  test('draws the dev overlay only when the URL has ?dev=1', async ({ page }) => {
    await openHome(page);
    await expect(page.getByTestId('dev-overlay')).toHaveCount(0);
    await openHome(page, '/?dev=1');
    await expect(page.getByTestId('dev-overlay')).toHaveCount(1);
    await scrollToP(page, AT.glow + 0.01);
    await expect(page.getByTestId('dev-overlay')).toContainText('p 0.');
  });
});

test.describe('Home story without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('every approved line is on the page, visible and in order, with nothing hidden and the full counter drawn', async ({ page }) => {
    await page.goto('/');
    const track = page.locator(TRACK);
    await expect(track).toHaveCount(1);
    await expect(track).not.toHaveAttribute('data-enhanced', 'true');
    for (const line of [...HEADLINES, ...COPY.problems.cards.flatMap((card) => [card.title, ...card.scenes])]) {
      await expect(page.getByText(line, { exact: true }).first(), line).toBeVisible();
    }
    for (const row of COPY.solution.rows) {
      await expect(page.getByText(row.before, { exact: true })).toBeVisible();
      await expect(page.getByText(row.after, { exact: true })).toBeVisible();
    }
    for (const step of COPY.how.steps) {
      await expect(page.getByRole('heading', { level: 3, name: `${step.label}.` })).toBeVisible();
      // The same approved lines are captions of "Ek order, teen log" further down: the story's own copy comes first in the page.
      await expect(page.getByText(step.line, { exact: true }).first()).toBeVisible();
    }
    // The tally and its empty fourth slot are printed, the five props are on the counter, and the section is not six screens tall without the script.
    await expect(page.getByTestId('tally-mark')).toHaveCount(3);
    for (const mark of await page.getByTestId('tally-mark').all()) await expect(mark).toBeVisible();
    await expect(page.getByTestId('tally-slot-4')).toBeVisible();
    await expect(page.getByTestId('slot4-caption')).toBeVisible();
    await expect(page.locator(`${TRACK} [data-object]`)).toHaveCount(5);
    const box = await track.boundingBox();
    const screen = page.viewportSize();
    expect(box && screen && box.height < screen.height * 5, 'the track is not six screens tall without the script').toBe(true);
  });
});
