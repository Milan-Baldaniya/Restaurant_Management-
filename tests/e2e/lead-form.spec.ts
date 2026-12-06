// The WhatsApp button, the call-back button and the call-back form, on the hidden CTA lab (/lab/cta, docs/website/design/cta-leads.md). Three
// things are checked: the WhatsApp button is drawn only when there is a number and then opens the approved message in a new tab; the form checks
// each field (message under it, focus on it), sends exactly what the server expects once, and answers with the approved line; and a refused send
// keeps what was typed, offers WhatsApp, and Escape closes the form and gives focus back. The server is never reached: /api/leads is answered by
// the test, so no lead is saved. A send waits (invisibly) until 3.25 s have passed since the token arrived, so the assertions that follow a send
// allow for that wait.
import { test, expect, type Page } from '@playwright/test';
import { settle } from './helpers/app';

const WHATSAPP_NUMBER = '919876543210';
const BRAND_ORANGE = 'rgb(247, 118, 26)';
/** WhatsApp's own green (--whatsapp, D-33): the fill of every WhatsApp button. */
const WHATSAPP_GREEN = 'rgb(37, 211, 102)';
const PREFILL = 'Namaste, mujhe Restonu ke baare mein poochna hai. Mera restaurant: ___, shehar: ___.';

interface LeadsMock {
  /** The token the mocked GET hands out (any string: the real route is not reached). */
  token: string;
  /** The JSON body of every POST, in order. */
  posts: unknown[];
}

async function mockLeads(page: Page, answer: { status: number; body: unknown } = { status: 201, body: { ok: true } }): Promise<LeadsMock> {
  const mock: LeadsMock = { token: `${Date.now() - 600_000}.x`, posts: [] };
  await page.route('**/api/leads', async (route) => {
    const request = route.request();
    if (request.method() === 'GET') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ token: mock.token }) });
      return;
    }
    mock.posts.push(request.postDataJSON());
    await route.fulfill({ status: answer.status, contentType: 'application/json', body: JSON.stringify(answer.body) });
  });
  return mock;
}

/** Clicks the first call-back button until the dialog is up: a click that lands before the page has hydrated does nothing. */
async function openDialog(page: Page) {
  const dialog = page.getByTestId('callback-dialog');
  await expect(async () => {
    await page.getByTestId('cta-callback').first().click();
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  return dialog;
}

async function fillForm(page: Page, mobile: string) {
  await page.getByTestId('lead-name').fill('Ramesh Patel');
  await page.getByTestId('lead-restaurant').fill('Patel Fastfood');
  await page.getByTestId('lead-city').fill('Surat');
  await page.getByTestId('lead-mobile').fill(mobile);
}

async function expectNoSidewaysScroll(page: Page, when: string) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
  expect(scrollWidth, `the page must not scroll sideways ${when}`).toBeLessThanOrEqual(clientWidth);
}

test.describe('CTA buttons and call-back form', () => {
  test('the WhatsApp button exists only with a number and opens the approved message; the call-back button is always there', async ({ page }) => {
    await page.goto('/lab/cta');
    await settle(page);
    // The lab draws the pair twice (a big place, a small one): the call-back button twice, the WhatsApp one not at all.
    await expect(page.getByTestId('cta-callback')).toHaveCount(2);
    const alone = page.getByTestId('cta-callback').first();
    await expect(alone).toBeVisible();
    await expect(alone).toHaveText('Call-back chahiye');
    await expect(page.getByTestId('cta-whatsapp')).toHaveCount(0);
    await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
    // Alone it is the page's one call to action: a brand-orange fill, never orange text.
    await expect(alone).toHaveCSS('background-color', BRAND_ORANGE);
    await expect(alone).not.toHaveCSS('color', BRAND_ORANGE);

    await page.goto(`/lab/cta?wa=${WHATSAPP_NUMBER}`);
    await settle(page);
    await expect(page.getByTestId('cta-whatsapp')).toHaveCount(2);
    const link = page.getByTestId('cta-whatsapp').first();
    await expect(link).toBeVisible();
    await expect(link).toHaveText('WhatsApp par poochiye');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
    const href = (await link.getAttribute('href')) ?? '';
    expect(href.startsWith(`https://wa.me/${WHATSAPP_NUMBER}?text=`), href).toBe(true);
    expect(decodeURIComponent(href.slice(href.indexOf('?text=') + '?text='.length))).toBe(PREFILL);
    // Next to it, WhatsApp is the filled button, in WhatsApp's own green, and the call-back one steps back to an outline.
    await expect(link).toHaveCSS('background-color', WHATSAPP_GREEN);
    await expect(page.getByTestId('cta-callback').first()).not.toHaveCSS('background-color', BRAND_ORANGE);
  });

  test('the form checks every field, sends exactly the lead once, and answers with the approved line', async ({ page }) => {
    const mock = await mockLeads(page);
    await page.goto('/lab/cta');
    await settle(page);
    const dialog = await openDialog(page);
    const name = page.getByTestId('lead-name');
    const mobile = page.getByTestId('lead-mobile');
    const consent = page.getByTestId('lead-consent');
    const submit = page.getByTestId('lead-submit');

    // It opens on its first field; a phone gets a sheet from the bottom, a bigger screen a card in the middle; the honeypot is out of reach.
    await expect(name).toBeFocused();
    await expect(dialog).toHaveAccessibleName('Call-back chahiye');
    const screen = page.viewportSize()!;
    await expect
      .poll(async () => {
        const box = await dialog.boundingBox();
        if (!box) return 'closed';
        if (screen.width <= 640) return box.x === 0 && box.width === screen.width && Math.round(box.y + box.height) === screen.height ? 'sheet' : 'moving';
        return Math.abs(box.x + box.width / 2 - screen.width / 2) <= 1 && box.width <= 520 && box.y > 0 ? 'card' : 'moving';
      })
      .toBe(screen.width <= 640 ? 'sheet' : 'card');
    const trap = page.getByTestId('lead-trap');
    await expect(trap).toHaveAttribute('name', 'enquiry_ref');
    await expect(trap).toHaveAttribute('tabindex', '-1');
    await expect(trap).toHaveAttribute('autocomplete', 'off');
    await expect(trap).not.toBeInViewport();
    await expectNoSidewaysScroll(page, 'with the form open');

    // 1. Nothing filled in: the first field says so, takes focus, and the one alert region speaks it.
    await submit.click();
    const nameError = page.getByTestId('lead-name-error');
    await expect(nameError).toHaveText('Apna naam likhiye.');
    await expect(name).toBeFocused();
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    const nameErrorId = await nameError.getAttribute('id');
    expect(nameErrorId).toBeTruthy();
    await expect(name).toHaveAttribute('aria-describedby', nameErrorId!);
    await expect(page.getByTestId('lead-error')).toHaveText('Apna naam likhiye.');
    await expect(page.getByTestId('lead-error')).toHaveAttribute('role', 'alert');
    expect(mock.posts, 'nothing is sent while a field is wrong').toHaveLength(0);

    // 2. Putting it right clears the message. A bad number gets the approved line under the number.
    await name.fill('Ramesh Patel');
    await expect(nameError).toHaveCount(0);
    await page.getByTestId('lead-restaurant').fill('Patel Fastfood');
    await page.getByTestId('lead-city').fill('Surat');
    await mobile.fill('12345');
    await submit.click();
    await expect(page.getByTestId('lead-mobile-error')).toHaveText('Number sahi nahi laga. 10 digit ka mobile number daaliye.');
    await expect(mobile).toBeFocused();
    await expect(mobile).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByTestId('lead-error')).toHaveText('Number sahi nahi laga. 10 digit ka mobile number daaliye.');
    expect(mock.posts).toHaveLength(0);

    // 3. A good number (written the way people write it) but the consent box, which starts unticked, is still empty.
    await expect(consent).not.toBeChecked();
    await mobile.fill('+91 98765 43210');
    await submit.click();
    const consentError = page.getByTestId('lead-consent-error');
    await expect(consentError).toHaveText('Aage badhne ke liye is box ko tick kijiye.');
    await expect(page.getByTestId('lead-mobile-error')).toHaveCount(0);
    await expect(consent).toBeFocused();
    await expect(consent).toHaveAttribute('aria-invalid', 'true');
    expect(await consent.getAttribute('aria-describedby')).toContain((await consentError.getAttribute('id')) ?? 'missing');
    expect(mock.posts).toHaveLength(0);

    // 4. Ticked: it goes out once, and the form is replaced by the approved line, which takes focus.
    await consent.check();
    await expect(consentError).toHaveCount(0);
    await submit.click();
    const success = page.getByTestId('lead-success');
    await expect(success).toHaveText('Mil gaya. Hum aapko phone karenge.', { timeout: 10_000 });
    await expect(success).toBeFocused();
    await expect(submit).toHaveCount(0);
    await expect(page.getByTestId('lead-close')).toHaveText('Band kijiye');
    expect(mock.posts).toEqual([{ name: 'Ramesh Patel', restaurant: 'Patel Fastfood', city: 'Surat', mobile: '9876543210', consent: true, token: mock.token, enquiry_ref: '' }]);
    await expectNoSidewaysScroll(page, 'after the lead was sent');

    // 5. Closed and opened again, it is a fresh form, not the old answer.
    await page.getByTestId('lead-close').click();
    await expect(dialog).toBeHidden();
    await openDialog(page);
    await expect(page.getByTestId('lead-success')).toHaveCount(0);
    await expect(page.getByTestId('lead-name')).toHaveValue('');
    await expect(page.getByTestId('lead-consent')).not.toBeChecked();
  });

  test('a refused send keeps what was typed and offers WhatsApp; Escape closes the form and gives focus back', async ({ page }) => {
    const mock = await mockLeads(page, { status: 429, body: { error: 'too-many' } });
    await page.goto(`/lab/cta?wa=${WHATSAPP_NUMBER}`);
    await settle(page);
    const opener = page.getByTestId('cta-callback').first();
    const dialog = await openDialog(page);
    await fillForm(page, '9876543210');
    await page.getByTestId('lead-consent').check();
    const submit = page.getByTestId('lead-submit');
    await submit.click();

    const alert = page.getByTestId('lead-error');
    await expect(alert).toHaveText('Bahut baar koshish ho chuki hai. Thodi der baad dobara koshish kijiye.', { timeout: 10_000 });
    await expect(alert).toBeVisible();
    await expect(alert).toHaveAttribute('role', 'alert');
    expect(mock.posts).toHaveLength(1);
    await expect(page.getByTestId('lead-success')).toHaveCount(0);
    // What was typed is still there, and the button is ready for another go.
    await expect(page.getByTestId('lead-name')).toHaveValue('Ramesh Patel');
    await expect(page.getByTestId('lead-restaurant')).toHaveValue('Patel Fastfood');
    await expect(page.getByTestId('lead-city')).toHaveValue('Surat');
    await expect(page.getByTestId('lead-mobile')).toHaveValue('9876543210');
    await expect(page.getByTestId('lead-consent')).toBeChecked();
    await expect(submit).toBeEnabled();
    await expect(submit).toHaveText('Bhejiye');
    await expect(submit).toBeFocused();
    // The visitor is not lost: the same message, with the restaurant and the city filled in, is one tap away on WhatsApp.
    await expect(page.getByText('Ya seedha WhatsApp par likhiye.')).toBeVisible();
    const fallback = page.getByTestId('lead-fallback-whatsapp');
    await expect(fallback).toHaveText('WhatsApp par poochiye');
    await expect(fallback).toHaveAttribute('target', '_blank');
    await expect(fallback).toHaveAttribute('rel', /noopener/);
    await expect(fallback).toHaveAttribute(
      'href',
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Namaste, mujhe Restonu ke baare mein poochna hai. Mera restaurant: Patel Fastfood, shehar: Surat.')}`,
    );

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });
});
