// The jelly lab (/lab/jelly): a hidden test page for how the marketing site's cards, buttons and arrivals feel. It is not part of the website, so these
// checks make sure it loads cleanly, stays out of search results, does not point into the product, can be used with a keyboard and a screen reader,
// keeps still when motion is switched off, and that the jelly behaves the way the owner asked on 2026-12-05: the shape sits on its bottom edge (the
// bottom stays put while the top comes down), a hover is a small wobble and a press a full one, there is no ring and no cursor circle, and a card
// that is still below the fold rises into place and lands with a wobble.
import { test, expect, type Locator } from '@playwright/test';
import { expectNoHorizontalOverflow, seriousViolations, settle, smallTouchTargets, watchErrors } from './helpers/app';

/** The element that wobbles: the box right around the card's button (its slot, one level further out, never moves). */
const body = (control: Locator) => control.locator('xpath=..');
const wobbles = (el: Locator) => el.evaluate((node) => node.getAnimations().filter((a) => a.constructor.name === 'Animation' && a.playState === 'running').length);

// The cards are the only buttons that carry a tone (the call-to-action buttons have none), and each starts with its title.
const card = (page: import('@playwright/test').Page, title: string) => page.locator('button[data-tone]').filter({ hasText: new RegExp(`^${title}`) });

test.describe('Jelly lab', () => {
  test('loads with no errors, in Hinglish, and is kept out of search results', async ({ page }) => {
    const errors = watchErrors(page);
    const response = await page.goto('/lab/jelly');
    expect(response?.status()).toBe(200);
    await settle(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi-Latn');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jelly lab');
    await expect(page.locator('a[href^="/r/"], a[href^="/admin"], a[href^="/kitchen"], a[href^="/platform"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('has no serious accessibility violations, 44px targets and no horizontal overflow', async ({ page }) => {
    await page.goto('/lab/jelly');
    await settle(page);
    expect(await seriousViolations(page)).toEqual([]);
    expect(await smallTouchTargets(page), 'controls under 44px').toEqual([]);
    await expectNoHorizontalOverflow(page);
  });

  test('has no ring and no cursor circle (the owner does not want them)', async ({ page }) => {
    await page.goto('/lab/jelly');
    await settle(page);
    await expect(page.locator('[data-ring], [class*="cursor"], [class*="ring"]')).toHaveCount(0);
  });

  test('a hover wobbles the card from its bottom edge: the bottom stays, the top comes down first, the slot never moves', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a hover needs a mouse');
    await page.goto('/lab/jelly');
    await settle(page);
    const order = card(page, 'Order');
    await order.scrollIntoViewIfNeeded();
    await page.mouse.move(2, 2);
    // Sample the wobbling box and its fixed slot on every frame, then bring the mouse onto the card.
    await order.evaluate((node) => {
      const box = node.parentElement!;
      const slot = box.parentElement!;
      const rows: { t: number; top: number; bottom: number; w: number; slotTop: number; slotBottom: number }[] = [];
      (window as unknown as { __rows: typeof rows }).__rows = rows;
      const t0 = performance.now();
      const frame = () => {
        const b = box.getBoundingClientRect();
        const s = slot.getBoundingClientRect();
        rows.push({ t: performance.now() - t0, top: b.top, bottom: b.bottom, w: b.width, slotTop: s.top, slotBottom: s.bottom });
        if (performance.now() - t0 < 1100) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    await order.hover();
    await page.waitForTimeout(1300);
    const rows = await page.evaluate(() => (window as unknown as { __rows: { t: number; top: number; bottom: number; w: number; slotTop: number; slotBottom: number }[] }).__rows);
    const rest = rows[0];
    const bottoms = rows.map((r) => r.bottom);
    expect(Math.max(...bottoms) - Math.min(...bottoms), 'the bottom edge must not move').toBeLessThan(0.6);
    expect(Math.max(...rows.map((r) => r.slotBottom)) - Math.min(...rows.map((r) => r.slotBottom)), 'the slot (the hit area) must not move').toBeLessThan(0.1);
    expect(Math.max(...rows.map((r) => r.slotTop)) - Math.min(...rows.map((r) => r.slotTop))).toBeLessThan(0.1);
    const heights = rows.map((r) => r.bottom - r.top);
    const restHeight = rest.bottom - rest.top;
    expect((Math.max(...heights) - Math.min(...heights)) / restHeight, 'it must visibly squash and stretch').toBeGreaterThan(0.02);
    expect((Math.max(...rows.map((r) => r.w)) - Math.min(...rows.map((r) => r.w))) / rest.w, 'the sides must bulge').toBeGreaterThan(0.01);
    // A squash first: within the first 250 ms the top moved DOWN (a larger top, the bottom being fixed) before it moved up past its rest.
    const early = rows.filter((r) => r.t < 250);
    expect(Math.max(...early.map((r) => r.top - rest.top)), 'the first swing is a squash').toBeGreaterThan(1);
  });

  test('a second hover within 350 ms does not restart the wobble, and nothing plays on leave', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a hover needs a mouse');
    await page.goto('/lab/jelly');
    await settle(page);
    const order = card(page, 'Order');
    await order.scrollIntoViewIfNeeded();
    const box = (await order.boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const progress = () => body(order).evaluate((node) => Number(node.getAnimations()[0]?.currentTime ?? -1));
    // Plain mouse moves, no actionability waits, so the whole sequence stays well inside the 350 ms cooldown.
    await page.mouse.move(2, 2);
    await page.mouse.move(x, y); // arrives: the wobble starts
    await page.mouse.move(2, 2); // leaves: nothing new plays
    await page.waitForTimeout(60);
    const before = await progress();
    expect(before, 'the first wobble must be running').toBeGreaterThan(0);
    await page.mouse.move(x, y); // comes straight back
    expect(await progress(), 'the running wobble must not be restarted inside the cooldown').toBeGreaterThanOrEqual(before);
    // Once it has finished, leaving starts nothing.
    await page.waitForTimeout(1100);
    expect(await wobbles(body(order))).toBe(0);
    await page.mouse.move(2, 2);
    await page.waitForTimeout(80);
    expect(await wobbles(body(order)), 'nothing plays on leave').toBe(0);
  });

  test('a press plays the full wobble, with a mouse or a finger', async ({ page }) => {
    await page.goto('/lab/jelly');
    await settle(page);
    const button = page.getByRole('button', { name: 'Order bhejo' });
    await button.scrollIntoViewIfNeeded();
    const box = (await button.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect.poll(() => wobbles(body(button))).toBe(1);
    await page.mouse.up();
  });

  test('keyboard activation wobbles too, and the switches report their state', async ({ page }) => {
    await page.goto('/lab/jelly');
    await settle(page);
    const menu = page.getByRole('button', { name: 'Menu dekho' });
    await menu.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => wobbles(body(menu))).toBe(1);
    const veg = page.getByRole('switch', { name: 'Sirf veg dikhao' });
    await expect(veg).toHaveAttribute('aria-checked', 'true');
    await veg.focus();
    await page.keyboard.press('Space');
    await expect(veg).toHaveAttribute('aria-checked', 'false');
    // A small control is plain: it answers, but it does not wobble.
    expect(await wobbles(veg)).toBe(0);
    const chip = page.getByRole('button', { name: 'Jain' });
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
  });

  test('a card that is still below the fold rises into place when scrolled into view, and lands with a wobble', async ({ page }) => {
    // A short window, so that the last card is below the fold on every project (a tall tablet shows the second row at once).
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 500 });
    await page.goto('/lab/jelly');
    await settle(page);
    const free = card(page, 'Free');
    const box = body(free);
    // Below the fold on every viewport: hidden, a little lower than its place.
    await expect(box).toHaveAttribute('data-arrive', 'pending');
    expect(await box.evaluate((node) => getComputedStyle(node).opacity)).toBe('0');
    await free.scrollIntoViewIfNeeded();
    await expect.poll(() => box.evaluate((node) => node.getAnimations().some((a) => a.constructor.name === 'Animation'))).toBe(true);
    await expect(box).not.toHaveAttribute('data-arrive', 'pending');
    // It finishes in its place, fully visible, with nothing left running.
    await expect.poll(() => box.evaluate((node) => getComputedStyle(node).opacity), { timeout: 4000 }).toBe('1');
    await expect.poll(() => wobbles(box), { timeout: 4000 }).toBe(0);
    expect(await box.evaluate((node) => getComputedStyle(node).translate)).toMatch(/^(none|0px(?: 0px)?)$/);
    await expectNoHorizontalOverflow(page);
  });

  test('the replay button makes the cards that are already on screen arrive again', async ({ page }) => {
    await page.goto('/lab/jelly');
    await settle(page);
    const scan = card(page, 'Scan');
    await scan.scrollIntoViewIfNeeded();
    await expect(body(scan)).not.toHaveAttribute('data-arrive', 'pending');
    await page.getByRole('button', { name: 'Arrive dobara dikhao' }).click();
    await expect.poll(() => body(card(page, 'Scan')).evaluate((node) => node.getAnimations().some((a) => a.constructor.name === 'Animation'))).toBe(true);
  });

  test('the motion switch answers its own tap, and afterwards nothing wobbles or hides', async ({ page, isMobile }) => {
    await page.goto('/lab/jelly');
    await settle(page);
    const halka = page.getByRole('switch', { name: /^Halka mode/ });
    await halka.click();
    await expect(halka).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'static');
    const button = page.getByRole('button', { name: 'Order bhejo' });
    const box = (await button.boundingBox())!;
    if (!isMobile) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    expect(await wobbles(body(button))).toBe(0);
    await page.mouse.up();
  });

  test('the sliders feed the jelly and the settings text follows them', async ({ page }) => {
    await page.goto('/lab/jelly');
    await settle(page);
    await expect(page.locator('#json')).toHaveValue(/"lab": "jelly-2"/);
    await expect(page.locator('#json')).toHaveValue(/"amplitude": 0\.14/);
    const hover = page.getByLabel(/Hover par kitna hile/);
    await hover.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#json')).toHaveValue(/"hoverShare": 0\.5/);
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.locator('#json')).toHaveValue(/"hoverShare": 0\.45/);
  });

  test('"copied" goes away as soon as the settings change', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/lab/jelly');
    await settle(page);
    await page.getByRole('button', { name: 'Settings copy' }).click();
    // Not getByRole('status'): every <output> (the slider values, the plate count) has that role too.
    const status = page.locator('span[role="status"]');
    await expect(status).toHaveText('Copy ho gaya');
    await page.getByLabel(/Uthne mein kitna samay/).focus();
    await page.keyboard.press('ArrowRight');
    await expect(status).toHaveText('');
  });

  test('with reduced motion nothing hides or wobbles, a press still shows, and the switch is locked on and says why', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/lab/jelly');
    await settle(page);
    await expect(page.locator('[data-motion="off"]')).toHaveCount(1);
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'static');
    // Everything is simply there: no card waits for a scroll.
    await expect(page.locator('[data-arrive="pending"]')).toHaveCount(0);
    const free = card(page, 'Free');
    expect(await body(free).evaluate((node) => getComputedStyle(node).opacity)).toBe('1');
    const button = page.getByRole('button', { name: 'Order bhejo' });
    await button.hover();
    await page.mouse.down();
    expect(await wobbles(body(button))).toBe(0);
    // No movement does not mean no answer: the control dims while it is pressed.
    expect(await button.evaluate((node) => getComputedStyle(node).opacity)).toBe('0.7');
    await page.mouse.up();
    const halka = page.getByRole('switch', { name: /^Halka mode/ });
    await expect(halka).toBeDisabled();
    await expect(halka).toHaveAttribute('aria-checked', 'true');
    await expect(halka).toHaveAccessibleName(/phone ki setting/);
  });
});
