// The jelly lab (/lab/jelly): a hidden test page for how taps, presses and hovers feel on the public site. It is not part of the website, so
// these checks only make sure it loads cleanly, stays out of search results, does not point into the product, can be used with a keyboard
// and a screen reader, keeps still when motion is switched off, and does not break the page while it wobbles (an independent review found
// the cases below: docs/website/design/interaction-lessons.md).
import { test, expect } from '@playwright/test';
import { expectNoHorizontalOverflow, seriousViolations, settle, smallTouchTargets, watchErrors } from './helpers/app';

/** Running wobbles on the element itself; CSS transitions (the press spring) are a different class and are not counted. */
const wobbles = (button: import('@playwright/test').Locator) =>
  button.evaluate((el) => el.getAnimations().filter((a) => a.constructor.name === 'Animation' && a.playState === 'running').length);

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

  test('a tap wobbles the button once, and two taps in one frame still leave one wobble running', async ({ page }) => {
    await page.goto('/lab/jelly');
    await settle(page);
    const button = page.getByRole('button', { name: 'Order bhejo' });
    await button.click();
    await expect.poll(() => wobbles(button)).toBe(1);
    // Two clicks in the same task, so there is no wait between them: a second wobble started without cancelling the first would make this 2.
    const live = await button.evaluate((el) => {
      (el as HTMLElement).click();
      (el as HTMLElement).click();
      return el.getAnimations().filter((a) => a.constructor.name === 'Animation' && a.playState === 'running').length;
    });
    expect(live).toBe(1);
  });

  test('keyboard activation wobbles too, and the switches report their state', async ({ page }) => {
    await page.goto('/lab/jelly');
    await settle(page);
    const veg = page.getByRole('switch', { name: 'Sirf veg dikhao' });
    await expect(veg).toHaveAttribute('aria-checked', 'true');
    await veg.focus();
    await page.keyboard.press('Space');
    await expect(veg).toHaveAttribute('aria-checked', 'false');
    await expect.poll(() => wobbles(veg)).toBe(1);
    const chip = page.getByRole('button', { name: 'Jain' });
    await expect(chip).toHaveAttribute('aria-pressed', 'false');
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
  });

  test('the motion switch answers its own tap without a wobble', async ({ page }) => {
    await page.goto('/lab/jelly');
    await settle(page);
    const halka = page.getByRole('switch', { name: /^Halka mode/ });
    await halka.click();
    await expect(halka).toHaveAttribute('aria-checked', 'true');
    // The handler that plays the wobble still sees the old setting on this very tap, so this switch has no feedback of its own.
    expect(await wobbles(halka)).toBe(0);
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'static');
  });

  test('a tap on a card does not widen the page while its ring is at full size', async ({ page }) => {
    await page.goto('/lab/jelly');
    await settle(page);
    // The last card: on a phone it is the one whose ring grows past the right edge of the screen.
    const card = page.getByRole('button', { name: /Kitchen/ });
    await card.click();
    const ring = () => card.evaluate((el) => el.querySelector('[data-ring]')!.getAnimations().length);
    await expect.poll(ring).toBeGreaterThan(0);
    await card.evaluate((el) =>
      el.querySelector('[data-ring]')!.getAnimations().forEach((a) => {
        a.pause();
        a.currentTime = 450;
      }),
    );
    await expectNoHorizontalOverflow(page);
  });

  test('a press at the very edge of a button still clicks (the hit area does not shrink with the button)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a mouse-only effect: a finger keeps its target');
    await page.goto('/lab/jelly');
    await settle(page);
    const button = page.getByRole('button', { name: 'Order bhejo' });
    const box = (await button.boundingBox())!;
    await page.mouse.move(box.x + 1.5, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(160); // the press has shrunk the box by now
    await page.mouse.up();
    await expect.poll(() => wobbles(button)).toBe(1);
  });

  test('the sliders bake a new spring and a new press, and the settings text follows them', async ({ page }) => {
    await page.goto('/lab/jelly');
    await settle(page);
    const lab = page.locator('[data-motion]').first();
    const inline = (name: string) => lab.evaluate((el, n) => (el as HTMLElement).style.getPropertyValue(n), name);
    const before = await inline('--spring-baked');
    expect(before).toMatch(/^linear\(0, /);
    const bounce = page.getByLabel(/Press ka uchhal/);
    await bounce.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    expect(await inline('--spring-baked')).not.toBe(before);
    await expect(page.locator('#json')).toHaveValue(/"bounce": 0\.45/);
    await expect(page.locator('#json')).toHaveValue(/"lab": "jelly-1"/);
    const press = page.getByLabel(/Press kitna dabe/);
    await press.focus();
    await page.keyboard.press('ArrowLeft');
    expect(await inline('--press')).toBe('0.95');
    await expect(page.locator('#json')).toHaveValue(/"press": 0\.95/);
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.locator('#json')).toHaveValue(/"bounce": 0\.35/);
    await expect(page.locator('#json')).toHaveValue(/"press": 0\.955/);
  });

  test('"copied" goes away as soon as the settings change', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/lab/jelly');
    await settle(page);
    await page.getByRole('button', { name: 'Settings copy' }).click();
    // Not getByRole('status'): every <output> (the slider values, the plate count) has that role too.
    const status = page.locator('span[role="status"]');
    await expect(status).toHaveText('Copy ho gaya');
    await page.getByLabel(/Press ka samay/).focus();
    await page.keyboard.press('ArrowRight');
    await expect(status).toHaveText('');
  });

  test('with reduced motion nothing wobbles, a press still shows, and the switch is locked on and says why', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/lab/jelly');
    await settle(page);
    await expect(page.locator('[data-motion="off"]')).toHaveCount(1);
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'static');
    const button = page.getByRole('button', { name: 'Order bhejo' });
    await button.click();
    expect(await wobbles(button)).toBe(0);
    // No movement does not mean no answer: the control dims while it is pressed.
    await button.hover();
    await page.mouse.down();
    expect(await button.evaluate((el) => getComputedStyle(el).opacity)).toBe('0.7');
    await page.mouse.up();
    const halka = page.getByRole('switch', { name: /^Halka mode/ });
    await expect(halka).toBeDisabled();
    await expect(halka).toHaveAttribute('aria-checked', 'true');
    await expect(halka).toHaveAccessibleName(/phone ki setting/);
  });
});
