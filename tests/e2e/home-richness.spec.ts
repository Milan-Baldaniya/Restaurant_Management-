// The richness round of the public home page (D-29, D-30): the Version 1 order-tracker shell, the Features bento (nine cards with a plan chip each, and a more-panel), the Screens tabs (four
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

  test('the responsive shell has desktop navigation and the compact mobile menu', async ({ page }, info) => {
    const errors = watchErrors(page);
    await open(page);
    await expect(page.getByTestId('tracker-dock')).toBeAttached();
    if (info.project.name === 'mobile') {
      await expect(page.getByTestId('desktop-nav')).toBeHidden();
      await expect(page.getByTestId('nav-menu-button')).toBeVisible();
      await expect(page.getByTestId('nav-sheet')).toHaveCount(0);
    } else {
      await expect(page.getByTestId('desktop-nav')).toBeVisible();
      await expect(page.getByTestId('nav-menu-button')).toBeHidden();
      await expect(page.getByTestId('nav-sheet')).toHaveCount(0);
      await expect(page.getByTestId('nav-links')).toHaveCount(0);
    }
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
  test('the removed hero and Table 7 story do not render, while the remaining page keeps its POS claim and guide', async ({ page }) => {
    await open(page);
    const trackers = page.locator('[data-testid="tracker-rail"], [data-testid="tracker-dock"]');
    await expect(trackers).toHaveCount(2);
    await expect(page.getByTestId('hero')).toHaveCount(0);
    await expect(page.getByTestId('counter-track')).toHaveCount(0);
    await expect(page.getByTestId('faces')).toBeVisible();

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Restaurant ke liye QR menu, order aur POS system');
    await expect(page.getByTestId('faq')).toContainText('POS system');

    const guides = page.locator('img[data-guide]');
    expect(await guides.count()).toBeGreaterThan(3);
    for (const alt of await guides.evaluateAll((nodes) => nodes.map((n) => `${n.getAttribute('alt')}|${n.getAttribute('aria-hidden')}`))) expect(alt).toBe('|true');
  });
  test('"Ek order, teen log" shows three clips in a horizontal mobile belt without a sound switch', async ({ page }, info) => {
    await open(page);
    const items = page.getByTestId('faces-item');
    await expect(items).toHaveCount(3);
    await expect(items.nth(0)).toContainText('Scan');
    await expect(items.nth(1)).toContainText('Kitchen');
    await expect(items.nth(2)).toContainText('Serve');
    // Every clip is an inline video with no controls. Mobile keeps these cards in a horizontal belt, not a vertical pinned track.
    const videos = page.locator('[data-testid="faces"] video');
    await expect(videos).toHaveCount(3);
    for (const flags of await videos.evaluateAll((nodes) => nodes.map((n) => `${n.hasAttribute('controls')}|${n.hasAttribute('playsinline')}`))) expect(flags).toBe('false|true');
    const toggle = page.getByTestId('sound-toggle');
    await expect(toggle).toHaveCount(0);
    if (info.project.name === 'mobile') {
      await expect(page.getByTestId('faces').locator('[data-mode="still"]')).toHaveCount(1);
      const belt = page.getByTestId('faces-list');
      const metrics = await belt.evaluate((element) => {
        const style = getComputedStyle(element);
        return { scrollWidth: element.scrollWidth, clientWidth: element.clientWidth, scrollHeight: element.scrollHeight, clientHeight: element.clientHeight, overflowY: style.overflowY, touchAction: style.touchAction };
      });
      expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth);
      expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.clientHeight);
      expect(metrics.overflowY).toBe('hidden');
      expect(metrics.touchAction).toBe('pan-x pan-y');
    }
  });
});
