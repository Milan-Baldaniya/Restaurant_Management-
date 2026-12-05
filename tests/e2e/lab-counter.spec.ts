// The counter lab (/lab/counter): spike S2 of the public website, the "Counter saaf" scroll stage with stand-in art (docs/website/design/
// storyboard-counter-saaf.md). A hidden test page, so these checks only make sure it does what the owner will judge on his phone: a tall section with
// one pinned stage driven by the native scroll position; the five objects leave the counter one by one, each with its Pehle -> Ab row; Table 7's three
// calls tick into the tally, each a beat sooner than the last, and the fourth never comes; the room behind the counter is as full at the end as at
// the start; the blank tent card lands with the ONE hero jelly at the end; "Halka mode", prefers-reduced-motion and a visitor without JavaScript all get
// a static pair (or plain text) with nothing moving; and nothing ever scrolls sideways.
//
// The page is scrolled by native scrolling to a chosen progress p (0 = the section's top at the top of the screen, 1 = the pinned stage lets go).
// The thresholds come from the page's own timeline (src/site/counter/timeline.ts) so the checks follow it; the lines of the approved copy are written
// out here again, on purpose, so that a changed word fails. The server is never reached: /api/leads is answered by the test.
import { test, expect, type Locator, type Page } from '@playwright/test';
import { OBJECT_NOTES, SLOT4_CAPTION, type ObjectId } from '../../src/site/counter/copy';
import { GONE_AT, LAND_AT, STATUS_AT, TALLY_AT } from '../../src/site/counter/timeline';
import { expectNoHorizontalOverflow, seriousViolations, settle, smallTouchTargets, watchErrors } from './helpers/app';

const BRAND_ORANGE = 'rgb(247, 118, 26)';
const STAGE = '[data-testid="counter-stage"]';

// The approved copy (docs/website/design/copy-spine.md, D-21), verbatim.
const PROBLEM_LINES = [
  'Menu card purana, rate naya',
  'Pyaaz ka bhaav badha. Menu card ka kya?',
  'Ek rate badla, poora menu dobara chhapna.',
  'Ek ghisa hua card sab table par ghoomta hai.',
  'Order likhna, parchi, aur rush',
  'Waiter ne likha, kitchen ne padha, beech mein kuch kho gaya.',
  'Rush mein parchi dab gayi.',
  'Table 7 teesri baar waiter ko bula raha hai.',
];
const ROWS: { before: string; after: string; plan: 'Free' | 'Pro' }[] = [
  { before: 'Ek ghisa hua card, sab table par', after: 'Har guest ke phone par apna menu, table ke QR se', plan: 'Free' },
  { before: 'Rate badla, menu dobara chhapa', after: 'Aap menu mein rate badliye; guest jab menu kholta hai, naya hi dikhta hai', plan: 'Free' },
  { before: 'Waiter ne likha, kitchen ne padha', after: 'Guest dish chunke khud order bhejta hai', plan: 'Pro' },
  { before: 'Parchi dab gayi, kho gayi', after: 'Parchi ki jagah kitchen screen par live ticket', plan: 'Pro' },
  { before: 'Table 7 phir waiter ko bula raha hai', after: 'Guest table se hi waiter ko bula sakta hai aur order ka status dekh sakta hai', plan: 'Pro' },
];
const HEADINGS = ['Roz ki wahi dikkatein', 'Pehle yeh tha. Ab yeh hai', 'Table 7 ka ek order, QR se bill tak', 'Ek message bhejiye. Baaki hum dekh lenge'];
const SERVE = 'Serve. Plate nikli, status badla, guest ke phone par dikhta hai';
const AI_LINE = 'Kuch visuals AI se bane hain aur sirf samjhane ke liye hain';

/** The lab asks for a lead token when the browser is idle: answer it here, so that nothing reaches the server and no lead can be saved. */
async function mockLeads(page: Page) {
  await page.route('**/api/leads', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ token: `${Date.now() - 600_000}.x` }) }),
  );
}

/** Opens the lab and waits until the pinned stage has painted its first scroll state. */
async function openLab(page: Page) {
  await mockLeads(page);
  await page.goto('/lab/counter');
  await settle(page);
  await expect(page.getByTestId('counter-track')).toHaveAttribute('data-enhanced', 'true');
  await expect(page.getByTestId('counter-track')).toHaveAttribute('data-ready', 'true');
}

/** Scrolls the page natively to progress `p` of the tall section and waits for two frames, so the stage has answered. */
async function scrollToP(page: Page, p: number) {
  await page.evaluate((target) => {
    const track = document.querySelector<HTMLElement>('[data-testid="counter-track"]');
    const stage = document.querySelector<HTMLElement>('[data-testid="counter-stage"]');
    if (!track || !stage) throw new Error('the counter stage is not on the page');
    const top = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top + target * (track.offsetHeight - stage.offsetHeight));
  }, p);
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
}

/** Counts every Element.animate() call from page load on: the only things that call it here are the jellies (the CSS slides do not). */
async function countAnimations(page: Page) {
  await page.addInitScript(() => {
    const counter = { started: 0 };
    (window as unknown as { __animations: typeof counter }).__animations = counter;
    const original = Element.prototype.animate;
    Element.prototype.animate = function patched(this: Element, ...args: Parameters<typeof original>) {
      counter.started += 1;
      return original.apply(this, args);
    };
  });
}
const animationsStarted = (page: Page) => page.evaluate(() => (window as unknown as { __animations: { started: number } }).__animations.started);

const objectAt = (page: Page, id: ObjectId) => page.locator(`${STAGE} [data-object="${id}"]`);
const computed = (el: Locator, property: 'opacity' | 'visibility') => el.evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), property);

test.describe('Counter lab', () => {
  test('loads clean, stays out of search results, carries the AI line and keeps 44px targets and AA contrast', async ({ page }) => {
    const errors = watchErrors(page);
    await mockLeads(page);
    const response = await page.goto('/lab/counter');
    expect(response?.status()).toBe(200);
    await settle(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi-Latn');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page).toHaveTitle('Counter lab');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Counter lab');
    await expect(page.locator('a[href^="/r/"], a[href^="/admin"], a[href^="/kitchen"], a[href^="/platform"]')).toHaveCount(0);
    // The persistent AI line sits in a caption beside the counter.
    await expect(page.getByTestId('ai-line')).toHaveText(AI_LINE);
    await expect(page.getByTestId('ai-line')).toBeVisible();
    // The real call-to-action closes the page (the WhatsApp button is drawn only when the build has a number).
    await expect(page.getByTestId('cta-callback')).toHaveCount(1);
    await expect(page.getByTestId('cta-callback')).toHaveText('Call-back chahiye');
    await expect(page.getByTestId('counter-track')).toHaveAttribute('data-ready', 'true');
    expect(await seriousViolations(page)).toEqual([]);
    expect(await smallTouchTargets(page), 'controls under 44px').toEqual([]);
    expect(errors).toEqual([]);
  });

  test('the five objects leave one by one with their rows, and the blank tent card lands at the end', async ({ page }) => {
    await countAnimations(page);
    await openLab(page);

    // At the start: five props on the counter, the spot of the tent card drawn but no card, and nothing animating by itself.
    await expect(page.locator(`${STAGE} [data-object]`)).toHaveCount(5);
    await expect(page.locator(`${STAGE} [data-object][data-gone="false"]`)).toHaveCount(5);
    await expect(page.getByTestId('tent-card')).toHaveCount(0);
    expect(await animationsStarted(page), 'nothing may animate before the scroll gets there').toBe(0);

    // One object leaves at the start of each Pehle -> Ab row, in the order of the rows: Free first (card, onion), then Pro (tray, slips, bell).
    for (let row = 0; row < OBJECT_NOTES.length; row += 1) {
      const p = GONE_AT[row] + 0.01;
      await scrollToP(page, p);
      const shown = page.locator(`[data-testid="counter-copy"] [data-row="${row}"]`);
      await expect(shown, `row ${row + 1} is on show at p=${p}`).toHaveAttribute('data-active', 'true');
      await expect(shown).toBeVisible();
      await expect(shown.getByTestId('plan-chip')).toHaveText(ROWS[row].plan);
      await expect(shown.getByText(ROWS[row].after, { exact: true })).toBeVisible();
      for (let i = 0; i < OBJECT_NOTES.length; i += 1) {
        await expect(objectAt(page, OBJECT_NOTES[i].id), `${OBJECT_NOTES[i].id} at p=${p}`).toHaveAttribute('data-gone', i <= row ? 'true' : 'false');
      }
    }

    // A gone object has really slid away and faded out, with a plain 200 ms CSS transition (a jelly would start a Web Animation).
    const card = objectAt(page, 'menuCard');
    await expect.poll(() => computed(card, 'opacity')).toBe('0');
    await expect(card).toBeHidden();
    expect(await card.evaluate((node) => getComputedStyle(node).transitionDuration)).toContain('0.2s');
    expect(await card.evaluate((node) => node.getAnimations().filter((a) => a.constructor.name === 'Animation').length)).toBe(0);
    await expect(page.getByTestId('tent-card')).toHaveCount(0);
    expect(await animationsStarted(page), 'no object may leave with a jelly').toBe(0);

    // The stage is a function of the scroll position alone: back up the page, the objects that left are back on the counter.
    await scrollToP(page, 0.5);
    for (let i = 0; i < OBJECT_NOTES.length; i += 1) {
      await expect(objectAt(page, OBJECT_NOTES[i].id), `${OBJECT_NOTES[i].id} at p=0.5`).toHaveAttribute('data-gone', i < 3 ? 'true' : 'false');
    }
    await scrollToP(page, 0);
    await expect(page.locator(`${STAGE} [data-object][data-gone="false"]`)).toHaveCount(5);

    // At the end of the scroll: all five are gone and the blank tent card has landed, in brand orange with dark ink, inside the one hero jelly.
    await scrollToP(page, 1);
    for (const note of OBJECT_NOTES) await expect(objectAt(page, note.id), `${note.id} at the end`).toHaveAttribute('data-gone', 'true');
    await expect(page.locator(`${STAGE} [data-object][data-gone="true"]`)).toHaveCount(5);
    const tent = page.getByTestId('tent-card');
    await expect(tent).toBeVisible();
    await expect(tent).toHaveCount(1);
    const wobbling = tent.locator('xpath=..');
    await expect.poll(() => computed(wobbling, 'opacity'), { timeout: 4000 }).toBe('1');
    await expect(wobbling).not.toHaveAttribute('data-arrive', 'pending');
    await expect(tent).toHaveCSS('background-color', BRAND_ORANGE);
    await expect(tent).not.toHaveCSS('color', BRAND_ORANGE);
    expect(await animationsStarted(page), 'the landing is played by exactly one jelly').toBe(1);
    await expect(page.getByText(SERVE, { exact: true })).toBeVisible();

    // And the card goes back off the counter when the visitor scrolls back before the landing.
    await scrollToP(page, 0.6);
    await expect(page.getByTestId('tent-card')).toHaveCount(0);
  });

  test("Table 7's three calls pop in one by one, each a beat sooner, and the fourth slot stays empty", async ({ page }) => {
    await openLab(page);
    const marks = page.locator(`${STAGE} [data-testid="tally-mark"]`);
    const popped = page.locator(`${STAGE} [data-testid="tally-mark"][data-on="true"]`);
    const slot = page.getByTestId('tally-slot-4');

    await expect(marks).toHaveCount(3);
    await expect(page.locator(`${STAGE} [data-testid="tally-num"]`)).toHaveText(['1', '2', '3']);
    await expect(popped).toHaveCount(0);
    await expect(slot).toHaveCount(1);

    // "Each a beat sooner": the gap between call 1 and 2 is longer than the gap between 2 and 3.
    expect(TALLY_AT[1] - TALLY_AT[0]).toBeGreaterThan(TALLY_AT[2] - TALLY_AT[1]);

    // One mark per threshold, and each popping mark is visible (it is the visual twin of the tick).
    for (let n = 1; n <= 3; n += 1) {
      const p = TALLY_AT[n - 1] + 0.005;
      await scrollToP(page, p);
      await expect(popped, `${n} call(s) at p=${p}`).toHaveCount(n);
      await expect(marks.nth(n - 1)).toBeVisible();
      if (n < 3) await expect(marks.nth(n)).toHaveAttribute('data-on', 'false');
    }

    // After the Problems: exactly three marks, in a row on the screen, and no fourth.
    await scrollToP(page, 0.34);
    await expect(marks).toHaveCount(3);
    await expect(popped).toHaveCount(3);
    await expect(slot).toHaveAttribute('data-on', 'false');
    await expect(page.getByTestId('slot4-caption')).toBeHidden();

    // After Serve: still three marks; the fourth slot is on show, empty, and says why in the owner's own words.
    await scrollToP(page, 1);
    await expect(marks).toHaveCount(3);
    await expect(popped).toHaveCount(3);
    await expect(slot).toBeVisible();
    await expect(slot).toBeEmpty();
    await expect(slot).toHaveText('');
    await expect(slot).toHaveAttribute('data-on', 'false');
    await expect(slot).toHaveAttribute('data-empty', 'true');
    await expect(page.getByTestId('slot4-caption')).toBeVisible();
    await expect(page.getByTestId('slot4-caption')).toHaveText(SLOT4_CAPTION);

    // The five blank status blocks (Pro) light one by one while the fourth call fails to come.
    const lit = page.locator(`${STAGE} [data-testid="status-block"][data-lit="true"]`);
    await expect(page.locator(`${STAGE} [data-testid="status-block"]`)).toHaveCount(5);
    await expect(lit).toHaveCount(5);
    await scrollToP(page, STATUS_AT[2] + 0.005);
    await expect(lit).toHaveCount(3);
    await scrollToP(page, STATUS_AT[0] - 0.01);
    await expect(lit).toHaveCount(0);
    await expect(page.getByTestId('status-strip')).toHaveAttribute('aria-label', 'Order status, five steps');

    // Scrolled back to the top, the marks are gone again.
    await scrollToP(page, 0);
    await expect(popped).toHaveCount(0);
  });

  test('the room behind the counter is as full at the end as at the start, and only the owner blocks change', async ({ page }) => {
    await openLab(page);
    const blobs = page.locator(`${STAGE} [data-testid="room-blob"]`);
    const room = () =>
      blobs.evaluateAll((nodes) =>
        nodes.map((node) => {
          const style = getComputedStyle(node);
          const box = node.getBoundingClientRect();
          return { opacity: style.opacity, visibility: style.visibility, width: Math.round(box.width), height: Math.round(box.height) };
        }),
      );

    const start = await room();
    expect(start.length, 'a row of blobs').toBeGreaterThanOrEqual(5);
    await expect(page.getByTestId('owner-start')).toHaveText('Owner (still)');
    await expect(page.getByTestId('owner-start')).toHaveAttribute('data-on', 'true');
    await expect(page.getByTestId('owner-end')).toHaveAttribute('data-on', 'false');

    await scrollToP(page, 1);
    await expect(objectAt(page, 'serviceBell')).toHaveAttribute('data-gone', 'true');
    await expect(page.getByTestId('owner-end')).toHaveText('Owner (still)');
    await expect(page.getByTestId('owner-end')).toHaveAttribute('data-on', 'true');
    await expect(page.getByTestId('owner-start')).toHaveAttribute('data-on', 'false');
    const end = await room();

    expect(end.length, 'the same number of blobs at the end').toBe(start.length);
    for (const blob of [...start, ...end]) {
      expect(blob.opacity).toBe('1');
      expect(blob.visibility).toBe('visible');
      expect(blob.height).toBeGreaterThan(20);
    }
    expect(end, 'the same room, the same size').toEqual(start);
    for (let i = 0; i < start.length; i += 1) await expect(blobs.nth(i)).toBeInViewport();

    // Halfway, with the counter half cleared, the room is still there.
    await scrollToP(page, 0.55);
    expect(await room()).toEqual(start);
  });

  test('Halka mode swaps the stage for the static pair: five captions, every line as text, nothing running or transitioning', async ({ page }) => {
    await openLab(page);
    const toggle = page.getByRole('switch', { name: /Halka mode/ });
    await expect(toggle).toHaveAccessibleName('Halka mode (animation kam)');
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('html')).not.toHaveAttribute('data-motion', 'static');
    await expect(page.getByTestId('counter-stage')).toHaveCount(1);
    await expect(page.getByTestId('static-pair')).toHaveCount(0);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'static');
    // The tier switch has no feedback of its own (interaction lesson 11): no transition on it, nothing animating.
    expect(await toggle.evaluate((node) => getComputedStyle(node).transitionDuration)).toBe('0s');

    await expect(page.getByTestId('counter-stage')).toHaveCount(0);
    await expect(page.getByTestId('counter-track')).toHaveCount(0);
    const pair = page.getByTestId('static-pair');
    await expect(pair).toBeVisible();

    // Two plates: the full counter and the cleared one, side by side where there is room and one above the other on a phone.
    const full = page.getByTestId('static-full');
    const cleared = page.getByTestId('static-cleared');
    await expect(full).toBeVisible();
    await expect(cleared).toBeVisible();
    const [a, b] = await Promise.all([full.boundingBox(), cleared.boundingBox()]);
    if (!a || !b) throw new Error('the two plates must have a box');
    if ((page.viewportSize()?.width ?? 0) >= 640) {
      expect(Math.abs(a.y - b.y), 'side by side').toBeLessThan(2);
      expect(b.x).toBeGreaterThan(a.x + a.width - 2);
    } else {
      expect(b.y, 'one above the other on a phone').toBeGreaterThanOrEqual(a.y + a.height - 2);
    }
    await expect(full.locator('[data-object][data-gone="false"]')).toHaveCount(5);
    await expect(cleared.locator('[data-object][data-gone="true"]')).toHaveCount(5);
    await expect(full.getByTestId('tent-card')).toHaveCount(0);
    await expect(cleared.getByTestId('tent-card')).toBeVisible();
    const fullBlobs = await full.getByTestId('room-blob').count();
    expect(fullBlobs).toBeGreaterThanOrEqual(5);
    await expect(cleared.getByTestId('room-blob')).toHaveCount(fullBlobs);

    // One DOM caption per object, in the order the objects leave.
    const captions = page.getByTestId('static-caption');
    await expect(captions).toHaveCount(5);
    await expect(captions).toHaveText(OBJECT_NOTES.map((note) => note.caption));
    for (const caption of await captions.all()) await expect(caption).toBeVisible();

    // The tally 1 - 2 - 3 stays on screen with no fourth mark; the status strip is a DOM strip; every approved line is plain text.
    await expect(page.locator('[data-testid="tally-mark"][data-on="true"]')).toHaveCount(3);
    await expect(page.getByTestId('tally-slot-4')).toBeEmpty();
    await expect(page.getByTestId('slot4-caption')).toHaveText(SLOT4_CAPTION);
    await expect(page.getByTestId('slot4-caption')).toBeVisible();
    await expect(page.locator('[data-testid="status-block"][data-lit="true"]')).toHaveCount(5);
    for (const line of [...PROBLEM_LINES, ...HEADINGS.slice(0, 3), SERVE, AI_LINE]) await expect(page.getByText(line, { exact: true })).toBeVisible();
    for (const row of ROWS) {
      await expect(page.getByText(row.before, { exact: true })).toBeVisible();
      await expect(page.getByText(row.after, { exact: true })).toBeVisible();
    }
    await expect(page.getByTestId('plan-chip')).toHaveText(ROWS.map((row) => row.plan));

    // Nothing is running and nothing can transition: no animation in the document, no element with a transition time.
    const running = await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === 'running').map((animation) => animation.constructor.name));
    expect(running, 'running animations').toEqual([]);
    const transitioning = await page.evaluate(() =>
      Array.from(document.querySelectorAll('*'))
        .filter((node) => getComputedStyle(node).transitionDuration.split(',').some((duration) => parseFloat(duration) > 0))
        .map((node) => `${node.tagName.toLowerCase()}.${String(node.getAttribute('class') ?? '')}`),
    );
    expect(transitioning, 'elements with a transition time').toEqual([]);
    expect(await seriousViolations(page)).toEqual([]);
    expect(await smallTouchTargets(page), 'controls under 44px').toEqual([]);

    // Switching Halka mode off brings the live stage back.
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('html')).not.toHaveAttribute('data-motion', 'static');
    await expect(page.getByTestId('counter-stage')).toHaveCount(1);
    await expect(page.getByTestId('static-pair')).toHaveCount(0);
  });

  test('prefers-reduced-motion gives the same static pair, with the Halka switch locked on and saying why', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mockLeads(page);
    await page.goto('/lab/counter');
    await settle(page);
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'static');
    await expect(page.getByTestId('static-pair')).toBeVisible();
    await expect(page.getByTestId('counter-stage')).toHaveCount(0);
    await expect(page.getByTestId('static-caption')).toHaveCount(5);
    const toggle = page.getByRole('switch', { name: /Halka mode/ });
    await expect(toggle).toBeDisabled();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByText('Locked on: this phone asks for reduced motion.')).toBeVisible();
    expect(await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === 'running').length)).toBe(0);
    await expectNoHorizontalOverflow(page);
  });

  test("html[data-motion='static'] written by anyone gives the same static pair, and removing it brings the stage back", async ({ page }) => {
    await openLab(page);
    await expect(page.getByTestId('counter-stage')).toHaveCount(1);
    await page.evaluate(() => {
      document.documentElement.dataset.motion = 'static';
    });
    await expect(page.getByTestId('static-pair')).toBeVisible();
    await expect(page.getByTestId('counter-stage')).toHaveCount(0);
    await expect(page.getByTestId('static-caption')).toHaveCount(5);
    await expect(page.getByRole('switch', { name: /Halka mode/ })).toHaveAttribute('aria-checked', 'true');
    await page.evaluate(() => {
      delete document.documentElement.dataset.motion;
    });
    await expect(page.getByTestId('counter-stage')).toHaveCount(1);
    await expect(page.getByTestId('static-pair')).toHaveCount(0);
    await expect(page.getByRole('switch', { name: /Halka mode/ })).toHaveAttribute('aria-checked', 'false');
  });

  test('the page never scrolls sideways, and the pinned stage fits its screen from the first scene to the last', async ({ page }) => {
    await openLab(page);
    const screen = page.viewportSize();
    if (!screen) throw new Error('the project has a viewport');
    for (const p of [0, 0.2, 0.34, 0.5, 0.8, 0.95, 1]) {
      await scrollToP(page, p);
      await expectNoHorizontalOverflow(page);
      const fit = await page.evaluate(() => {
        const box = (selector: string) => document.querySelector<HTMLElement>(selector);
        const stage = box('[data-testid="counter-stage"]');
        const copy = box('[data-testid="counter-copy"]');
        const frame = box('[data-testid="counter-frame"]');
        if (!stage || !copy || !frame) return null;
        const stageBox = stage.getBoundingClientRect();
        const copyBox = copy.getBoundingClientRect();
        return {
          stageTop: Math.round(stageBox.top),
          stageHeight: Math.round(stageBox.height),
          stageOverflow: stage.scrollHeight - stage.clientHeight,
          frameOverflow: frame.scrollHeight - frame.clientHeight,
          copyBottom: Math.round(copyBox.bottom),
          copySideways: copy.scrollWidth - copy.clientWidth,
          viewport: window.innerHeight,
        };
      });
      expect(fit, `the stage, its frame and its words exist at p=${p}`).not.toBeNull();
      if (!fit) continue;
      expect(Math.abs(fit.stageTop), `the stage is pinned at p=${p}`).toBeLessThanOrEqual(1);
      expect(fit.stageHeight, `the stage is one screen tall at p=${p}`).toBe(fit.viewport);
      expect(fit.stageOverflow, `nothing of the stage is clipped at p=${p}`).toBeLessThanOrEqual(1);
      expect(fit.frameOverflow, `nothing of the counter is clipped at p=${p}`).toBeLessThanOrEqual(1);
      expect(fit.copyBottom, `the words end on the screen at p=${p}`).toBeLessThanOrEqual(fit.viewport + 1);
      expect(fit.copySideways, `the words do not overflow sideways at p=${p}`).toBeLessThanOrEqual(0);
    }
    // The section is about six screens tall: five of scrolling with the stage pinned.
    const tall = await page.evaluate(() => {
      const track = document.querySelector<HTMLElement>('[data-testid="counter-track"]');
      return track ? track.offsetHeight / window.innerHeight : 0;
    });
    expect(tall).toBeGreaterThan(5.5);
    expect(tall).toBeLessThan(6.5);

    // The closing buttons, below the section.
    await page.getByTestId('cta-callback').scrollIntoViewIfNeeded();
    await expect(page.getByTestId('cta-callback')).toBeInViewport();
    await expectNoHorizontalOverflow(page);

    // And in Halka mode.
    await page.getByRole('switch', { name: /Halka mode/ }).click();
    await expect(page.getByTestId('static-pair')).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("every tick of Table 7's tally and the landing of the tent card is paired with its haptic", async ({ page }) => {
    // A browser with no vibration motor: patch navigator.vibrate and let the phone say it has a touch screen, so haptics.ts treats it as an Android.
    await page.addInitScript(() => {
      const pulses: (number | number[])[] = [];
      (window as unknown as { __pulses: typeof pulses }).__pulses = pulses;
      Object.defineProperty(navigator, 'vibrate', {
        configurable: true,
        value: (pattern: number | number[]) => {
          // `vibrate(0)` is the "stop" that useHaptics sends whenever a component using it goes away (the tent card's Jelly does when it is
          // scrolled back off): it is not a pulse.
          if (pattern !== 0) pulses.push(pattern);
          return true;
        },
      });
      const real = window.matchMedia.bind(window);
      window.matchMedia = (query: string) => {
        const list = real(query);
        if (query !== '(pointer: coarse)') return list;
        return new Proxy(list, {
          get: (target, key) => {
            if (key === 'matches') return true;
            const value: unknown = Reflect.get(target, key, target);
            return typeof value === 'function' ? value.bind(target) : value;
          },
        });
      };
    });
    await openLab(page);
    const pulses = () => page.evaluate(() => (window as unknown as { __pulses: (number | number[])[] }).__pulses.slice());
    // Chrome (and src/lib/haptics.ts) keep vibration off until the page has been touched once.
    await page.mouse.click(4, 4);
    expect(await pulses()).toEqual([]);

    for (let n = 1; n <= 3; n += 1) {
      await scrollToP(page, TALLY_AT[n - 1] + 0.005);
      await expect.poll(pulses, { message: `a tick for call ${n}` }).toHaveLength(n);
      await page.waitForTimeout(120); // haptics.ts keeps two ticks at least 80 ms apart
    }
    expect(await pulses()).toEqual([10, 10, 10]);

    // Scrolling on through the Solution fires nothing; the landing of the tent card fires `success`, once.
    await scrollToP(page, 0.6);
    await page.waitForTimeout(120);
    expect(await pulses()).toHaveLength(3);
    await scrollToP(page, LAND_AT + 0.02);
    await expect.poll(pulses).toHaveLength(4);
    expect((await pulses())[3]).toEqual([20, 50, 30]);
    await page.waitForTimeout(300);
    expect(await pulses(), 'the landing fires its haptic once').toHaveLength(4);

    // Scrolling back up un-pops the marks and takes the card away, silently: a twin never fires for something that goes away.
    await scrollToP(page, 0.1);
    await page.waitForTimeout(300);
    expect(await pulses()).toHaveLength(4);
  });
});

test.describe('Counter lab without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('every approved line is on the page, visible and in order, with nothing hidden', async ({ page }) => {
    await page.goto('/lab/counter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Counter lab');
    for (const line of [...PROBLEM_LINES, ...HEADINGS, SERVE, AI_LINE]) await expect(page.getByText(line, { exact: true }), line).toBeVisible();
    for (const row of ROWS) {
      await expect(page.getByText(row.before, { exact: true })).toBeVisible();
      await expect(page.getByText(row.after, { exact: true })).toBeVisible();
    }
    // The server markup is the stage with nothing pinned and nothing hidden: the three marks and the empty fourth slot are all on show.
    await expect(page.getByTestId('tally-mark')).toHaveCount(3);
    for (const mark of await page.getByTestId('tally-mark').all()) await expect(mark).toBeVisible();
    await expect(page.getByTestId('tally-slot-4')).toBeVisible();
    const track = page.getByTestId('counter-track');
    await expect(track).not.toHaveAttribute('data-enhanced', 'true');
    const box = await track.boundingBox();
    const screen = page.viewportSize();
    expect(box && screen && box.height < screen.height * 5, 'the section is not six screens tall without the script').toBe(true);
  });
});
