// The stage at the top of the home page: a phone that works (popular dishes, its own language, Add, Place order), the kitchen ticket that
// arrives, the QR card, the vibration switch, and the lighter tiers. Haptics are checked through a recorder standing in for
// navigator.vibrate (a real phone is the last word on how they feel).
import { test, expect, type Page } from '@playwright/test';
import { settle } from './helpers/app';

const RECORDER = () => {
  (window as unknown as { __vibes: unknown[] }).__vibes = [];
  navigator.vibrate = ((pattern: number | number[]) => {
    (window as unknown as { __vibes: unknown[] }).__vibes.push(pattern);
    return true;
  }) as typeof navigator.vibrate;
};
const vibes = (page: Page) => page.evaluate(() => (window as unknown as { __vibes: unknown[] }).__vibes);

const open = async (page: Page, query = '?lang=en') => {
  await page.goto(`/${query}`);
  await settle(page);
  await expect(page.getByTestId('hero-stage')).toBeVisible();
  // The tier is chosen after the page has mounted; wait for it before touching anything.
  await expect(page.locator('html')).toHaveAttribute('data-motion', /static|lite|full/);
};

test.describe('Home stage', () => {
  test('a phone, its dishes, the kitchen ticket and (from a tablet up) the QR card are there', async ({ page }) => {
    await open(page);
    await expect(page.getByTestId('phone-frame')).toBeVisible();
    await expect(page.getByTestId('coverflow').locator('[aria-roledescription="slide"]')).toHaveCount(6);
    await expect(page.getByTestId('kitchen-ticket').first()).toBeVisible();
    const width = page.viewportSize()!.width;
    if (width >= 600) await expect(page.getByTestId('qr-tent')).toBeVisible();
    else await expect(page.getByTestId('qr-tent')).toBeHidden();
  });

  test('the carousel is a real carousel: a name, buttons that work, and one dish current at a time', async ({ page }) => {
    await open(page);
    const flow = page.getByTestId('coverflow');
    await expect(flow).toHaveAttribute('aria-roledescription', 'carousel');
    await expect(page.getByTestId('flow-prev')).toBeDisabled();
    await expect(page.getByTestId('flow-paneer-tikka')).toHaveAttribute('aria-current', 'true');
    await page.getByTestId('flow-next').click();
    await expect(page.getByTestId('flow-masala-dosa')).toHaveAttribute('aria-current', 'true');
    await expect(page.getByTestId('flow-paneer-tikka')).not.toHaveAttribute('aria-current', 'true');
    await expect(page.getByTestId('demo-dish-masala-dosa')).toBeVisible();
    await expect(page.getByTestId('flow-prev')).toBeEnabled();
  });

  test('add a dish and place the order: the ticket for it arrives beside the phone', async ({ page }) => {
    await open(page);
    const screen = page.getByTestId('phone-screen');
    await expect(page.getByTestId('demo-place')).toBeDisabled();
    await screen.getByTestId('add').click();
    await expect(screen.getByTestId('demo-total')).toContainText('260');
    await expect(page.getByTestId('demo-place')).toBeEnabled();
    await page.getByTestId('demo-place').click();
    // The order is sent, the phone's order is empty again, and a new ticket for it appears on the pass.
    await expect(screen.getByTestId('demo-total')).toContainText('0');
    const ticket = page.getByTestId('kitchen-ticket').first();
    await expect(ticket).toContainText('#1026');
    await expect(ticket).toContainText('Paneer tikka');
    await expect(page.getByTestId('demo-place')).toBeDisabled();
  });

  test('the phone has its own language: choosing Hindi on it changes the phone and nothing else', async ({ page }) => {
    await open(page);
    await page.getByTestId('phone-lang-hi').click();
    await expect(page.getByTestId('demo-dish-paneer-tikka')).toContainText('पनीर टिक्का');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('One QR on every table');
    await expect(page.getByTestId('phone-lang-hi')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('phone-lang-en')).toHaveAttribute('aria-pressed', 'false');
  });

  test('when the page changes language the phone follows it', async ({ page }) => {
    await open(page);
    await page.goto('/?lang=gu');
    await settle(page);
    await expect(page.getByTestId('phone-lang-gu')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('demo-dish-paneer-tikka')).toContainText('પનીર ટીક્કા');
  });

  test('the Indic fonts are not downloaded for an English page (the language names use two tiny subsets)', async ({ page }) => {
    const fonts: string[] = [];
    page.on('response', (r) => {
      if (r.url().endsWith('.woff2')) fonts.push(r.url().split('/').pop()!);
    });
    await open(page);
    // Wait for the Latin faces, then check nothing big for Devanagari or Gujarati came with them.
    const names = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => e.name.endsWith('.woff2')).map((e) => ({ file: e.name.split('/').pop(), bytes: (e as PerformanceResourceTiming).encodedBodySize })));
    for (const font of names) expect(font.bytes, `${font.file} is not a full Indic face`).toBeLessThan(100_000);
    expect(fonts.some((f) => f.startsWith('autonym-')), 'the language-name subsets are used').toBe(true);
  });
});

test.describe('Home stage on a touch phone', () => {
  test.use({ hasTouch: true });

  // A forced tier is final. Left alone, the page measures its own frame rate after it settles and can drop to `static` (which never
  // vibrates) on a busy machine: these tests are about the haptics, not about how fast the runner is.
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => ((window as unknown as { __RESTONU_MOTION_TIER__: string }).__RESTONU_MOTION_TIER__ = 'lite'));
  });

  test('Add, Place order and the arriving ticket each vibrate, once the visitor has touched the page', async ({ page }) => {
    await page.addInitScript(RECORDER);
    await page.addInitScript(() => localStorage.setItem('rm:v1:haptics', 'on'));
    await open(page);
    await expect(page.getByTestId('hero-stage')).not.toHaveAttribute('data-tier', 'static');
    expect(await vibes(page), 'nothing before the first touch').toEqual([]);

    await page.getByTestId('phone-screen').getByTestId('add').tap();
    await page.waitForTimeout(120); // two haptics closer than 60 ms are one, and a person is never that quick
    await page.getByTestId('demo-place').tap();
    await expect(page.getByTestId('kitchen-ticket').first()).toContainText('#1026');
    const seen = await vibes(page);
    expect(seen).toContainEqual(20); // tap: the dish was added
    expect(seen).toContainEqual([20, 50, 30]); // success: the order was placed
    expect(seen).toContainEqual([30, 90, 30]); // ticket: it arrived in the kitchen
  });

  test('with the switch off nothing vibrates, and the switch is there to turn it on again', async ({ page }) => {
    await page.addInitScript(RECORDER);
    await page.addInitScript(() => localStorage.setItem('rm:v1:haptics', 'off'));
    await open(page);
    await expect(page.getByTestId('haptics-toggle')).toBeVisible();
    await page.getByTestId('phone-screen').getByTestId('add').tap();
    await page.getByTestId('demo-place').tap();
    await expect(page.getByTestId('kitchen-ticket').first()).toContainText('#1026');
    expect(await vibes(page)).toEqual([]);

    // Switching it on is itself a haptic (the tap that does it is also the permission), and the next action vibrates.
    await page.getByTestId('haptics-toggle').tap();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('rm:v1:haptics'))).toBe('on');
    await page.waitForTimeout(120); // the switch's own tick and the next tap are one haptic if they are closer than 60 ms
    await page.getByTestId('phone-screen').getByTestId('add').tap();
    await expect.poll(() => vibes(page)).toContainEqual(20);
  });

  test('a phone without vibration shows no switch', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'vibrate', { value: undefined, configurable: true }));
    await open(page);
    await expect(page.getByTestId('haptics-toggle')).toHaveCount(0);
  });
});

test.describe('Home stage tiers', () => {
  test('the static tier has no 3D, no tilt, no ticket animation, no vibration, and everything still works', async ({ page }) => {
    await page.addInitScript(RECORDER);
    await page.addInitScript(() => {
      (window as unknown as { __RESTONU_MOTION_TIER__: string }).__RESTONU_MOTION_TIER__ = 'static';
      localStorage.setItem('rm:v1:haptics', 'on');
    });
    await open(page);
    await expect(page.getByTestId('hero-stage')).toHaveAttribute('data-tier', 'static');
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'static');
    const transform = await page.getByTestId('phone-frame').evaluate((el) => getComputedStyle(el).transform);
    expect(transform, 'the phone is flat').toBe('none');
    await page.getByTestId('phone-screen').getByTestId('add').click();
    await page.getByTestId('demo-place').click();
    await expect(page.getByTestId('kitchen-ticket').first()).toContainText('#1026');
    expect(await vibes(page)).toEqual([]);
  });

  test('the full tier turns the phone a few degrees and a mouse can tilt it by no more than four', async ({ page }) => {
    test.skip(page.viewportSize()!.width < 600, 'a phone has no mouse');
    await page.addInitScript(() => ((window as unknown as { __RESTONU_MOTION_TIER__: string }).__RESTONU_MOTION_TIER__ = 'full'));
    await open(page);
    await expect(page.getByTestId('hero-stage')).toHaveAttribute('data-tier', 'full');
    const matrix = await page.getByTestId('phone-frame').evaluate((el) => getComputedStyle(el).transform);
    expect(matrix, 'the phone has a resting pose').not.toBe('none');
    await page.getByTestId('hero-stage').scrollIntoViewIfNeeded();
    const box = (await page.getByTestId('hero-stage').boundingBox())!;
    // Near the far corner, but inside its rounded edge (the very corner of the box belongs to the page behind it).
    await page.mouse.move(box.x + box.width - 32, Math.min(box.y + box.height - 32, page.viewportSize()!.height - 32));
    await expect.poll(async () => page.getByTestId('hero-stage').evaluate((el) => el.style.getPropertyValue('--tx'))).not.toBe('');
    const tx = parseFloat(await page.getByTestId('hero-stage').evaluate((el) => el.style.getPropertyValue('--tx')));
    const ty = parseFloat(await page.getByTestId('hero-stage').evaluate((el) => el.style.getPropertyValue('--ty')));
    expect(Math.abs(tx)).toBeLessThanOrEqual(4);
    expect(Math.abs(ty)).toBeLessThanOrEqual(3);
  });

  test('reduced motion puts the page in the static tier', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await expect(page.getByTestId('hero-stage')).toHaveAttribute('data-tier', 'static');
  });
});
