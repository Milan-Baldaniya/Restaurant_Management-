// The richness round of the public home page (D-29, D-30): a real nav with five anchors, the Features bento (nine cards with a plan chip each, and a more-panel), the Screens tabs (four
// product screens), the Proof section ("hum bana ke denge, 1 se 3 working days"), the WhatsApp button that appears with a number (or the `?wa=` preview) and never
// without one, and no price for the Pro plan anywhere (D-27). Short on purpose (D-25): mobile and laptop only.
import { test, expect, type Page } from '@playwright/test';
import { settle, watchErrors } from './helpers/app';

const PREVIEW = '/?wa=919876543210';

async function open(page: Page, url = '/') {
  await page.goto(url);
  await settle(page);
}

test.describe('Home richness', () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name === 'tablet', 'mobile and laptop only (D-25)');
  });

  test('the nav has its five anchors and each one points at a section that exists', async ({ page }, info) => {
    const errors = watchErrors(page);
    await open(page);
    if (info.project.name === 'mobile') {
      await page.getByTestId('nav-menu-button').click();
      await expect(page.getByTestId('nav-sheet')).toBeVisible();
    }
    const scope = info.project.name === 'mobile' ? page.getByTestId('nav-sheet') : page.getByTestId('nav-links');
    const hrefs = await scope.locator('a[href^="#"]').evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
    expect(hrefs).toEqual(['#features', '#screens', '#scan', '#plans', '#faq']);
    for (const href of hrefs) await expect(page.locator(href), `${href} exists`).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('the Features bento has nine cards, each marked Free or Pro, a closed more-panel, and never shows a price for Pro', async ({ page }) => {
    await open(page);
    const cards = page.getByTestId('feature-card');
    await expect(cards).toHaveCount(9);
    const plans = await cards.evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-plan')));
    expect(plans.filter((p) => p === 'Free')).toHaveLength(5);
    expect(plans.filter((p) => p === 'Pro')).toHaveLength(4);
    const more = page.getByTestId('features-more');
    await expect(more).not.toHaveAttribute('open', '');
    await page.getByTestId('features-more-summary').click();
    await expect(more).toHaveAttribute('open', '');
    await expect(page.getByTestId('features-more-chip').first()).toBeVisible();
    const text = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
    expect(text, 'no rupee price for the Pro plan').not.toMatch(/(₹|\bRs\.?)\s?\d{3,}\s*(\/|per|mahine|month)/i);
  });

  test('the Screens tabs switch between five product screens with the right ARIA state', async ({ page }) => {
    await open(page);
    await page.locator('#screens').scrollIntoViewIfNeeded();
    const tabs = page.getByTestId('screen-tab');
    await expect(tabs).toHaveCount(5);
    expect(await tabs.evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-screen')))).toEqual(['guest', 'editor', 'orders', 'kitchen', 'pos']);
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
    for (const [i, name] of ['guest', 'editor', 'orders', 'kitchen', 'pos'].entries()) {
      await tabs.nth(i).click();
      await expect(tabs.nth(i)).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator(`[data-testid="screen-panel"]:visible`)).toHaveCount(1);
      await expect(page.locator(`[data-testid="screen-tab"][data-screen="${name}"]`)).toHaveAttribute('aria-selected', 'true');
    }
    // Keyboard: Home goes to the first tab, End to the last, and the selection follows.
    await tabs.nth(4).focus();
    await page.keyboard.press('Home');
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('End');
    await expect(tabs.nth(4)).toHaveAttribute('aria-selected', 'true');
  });

  test('the Proof section makes the offer in the approved words', async ({ page }) => {
    await open(page);
    const proof = page.getByTestId('proof');
    await expect(proof).toContainText('Menu aapka, banane ka kaam hamara');
    await expect(proof).toContainText('Aap menu ki photo bhejiye, hum hi bana ke denge.');
    await expect(proof).toContainText('Taiyaar hone mein 1 se 3 working days.');
  });

  test('WhatsApp buttons appear with a number (the ?wa= preview) and are not drawn without one', async ({ page }) => {
    await open(page);
    await expect(page.locator('a[href*="wa.me"]'), 'no number, no WhatsApp link').toHaveCount(0);
    await open(page, PREVIEW);
    const links = page.locator('a[href*="wa.me"]');
    await expect.poll(() => links.count()).toBeGreaterThan(0);
    const hrefs = await links.evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href') ?? ''));
    for (const href of hrefs) expect(href).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/);
  });
  test('the order tracker leaves with the story, the POS claim is on the page and the cartoon guide is decorative', async ({ page }) => {
    await open(page);
    const trackers = page.locator('[data-testid="tracker-rail"], [data-testid="tracker-dock"]');
    const shownStates = () => trackers.evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-shown')));
    // Near the end of the pinned story (the last chapter): the tracker is on. The scroll is repeated inside the poll because the page can still shift (pictures arriving)
    // between measuring the track and the scroll landing.
    await expect
      .poll(async () => {
        await page.evaluate(() => {
          const track = document.querySelector<HTMLElement>('[data-testid="counter-track"]');
          if (!track) return;
          window.scrollTo({ top: track.getBoundingClientRect().top + window.scrollY + 0.95 * (track.offsetHeight - window.innerHeight), behavior: 'instant' });
        });
        return shownStates();
      })
      .toEqual(['true', 'true']);
    // Past the last chapter (Features begins) the tracker is gone, on the phone's dock and on the bar's strip alike.
    await page.evaluate(() => document.getElementById('features')?.scrollIntoView({ behavior: 'instant', block: 'start' }));
    await expect.poll(shownStates).toEqual(['false', 'false']);

    await expect(page.getByRole('heading', { level: 1 })).toContainText('POS');
    await expect(page.getByTestId('faq')).toContainText('POS system');

    const guides = page.locator('img[data-guide]');
    expect(await guides.count()).toBeGreaterThan(3);
    for (const alt of await guides.evaluateAll((nodes) => nodes.map((n) => `${n.getAttribute('alt')}|${n.getAttribute('aria-hidden')}`))) expect(alt).toBe('|true');
  });
  test('"Ek order, teen log" shows three clips of the order, one per step, and a sound switch', async ({ page }) => {
    await open(page);
    const items = page.getByTestId('faces-item');
    await expect(items).toHaveCount(3);
    await expect(items.nth(0)).toContainText('Scan');
    await expect(items.nth(1)).toContainText('Kitchen');
    await expect(items.nth(2)).toContainText('Serve');
    // Every clip is an inline video with no controls (the files carry their quiet sound bed, D-37: it plays with sound unless the browser refuses; the toggle says so).
    const videos = page.locator('[data-testid="faces"] video');
    await expect(videos).toHaveCount(3);
    for (const flags of await videos.evaluateAll((nodes) => nodes.map((n) => `${n.hasAttribute('controls')}|${n.hasAttribute('playsinline')}`))) expect(flags).toBe('false|true');
    const toggle = page.getByTestId('sound-toggle');
    await expect(toggle).toHaveCount(1);
    await expect(toggle).toHaveAttribute('aria-pressed', /true|false/);
  });
});
