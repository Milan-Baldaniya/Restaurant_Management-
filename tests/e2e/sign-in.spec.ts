// Staff sign-in at /admin/login. The demo account is resolved locally, so these tests never need the database.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, seriousViolations, settle, setTheme, smallTouchTargets, watchErrors, waitForMode } from './helpers/app';

const shot = (page: import('@playwright/test').Page, name: string, testInfo: import('@playwright/test').TestInfo) =>
  process.env.PW_SHOTS ? page.screenshot({ path: `test-results/app-shots/${name}-${testInfo.project.name}.png`, fullPage: true }) : Promise.resolve();

test.describe('Sign in /admin/login', () => {
  for (const lang of LANGUAGES) {
    test(`renders cleanly in ${lang}`, async ({ page }, testInfo) => {
      const errors = watchErrors(page);
      await page.goto(`/admin/login?lang=${lang}`);
      await settle(page);
      await shot(page, `signin-${lang}`, testInfo);

      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), 'controls under 44px').toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('has no serious accessibility violations (light and dark)', async ({ page }) => {
    // Reduced motion collapses theme transitions, so axe never samples a colour mid-fade.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const appearance of ['light', 'dark'] as const) {
      await setTheme(page, { appearance });
      await page.goto('/admin/login');
      await settle(page);
      await waitForMode(page, appearance);
      expect(await seriousViolations(page), appearance).toEqual([]);
    }
  });

  test('empty submit explains each field and focuses the first', async ({ page }, testInfo) => {
    await page.goto('/admin/login');
    await settle(page);
    await page.getByTestId('sign-in-submit').click();

    await expect(page.getByText('Enter your email or 10-digit mobile number')).toBeVisible();
    await expect(page.getByText('Enter your password')).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeFocused();
    await shot(page, 'signin-validation', testInfo);
  });

  test('focusing a field draws no blue box around the inner input', async ({ page }) => {
    await page.goto('/admin/login');
    await settle(page);
    for (const name of ['email', 'password']) {
      const input = page.locator(`input[name="${name}"]`);
      await input.click();
      await expect(input).toBeFocused();
      // The Tailwind forms plugin used to add a blue box-shadow ring here. The field draws its own indicator
      // (thicker bottom edge and label colour), so the bare input must show neither a ring nor an outline.
      const style = await input.evaluate((el) => {
        const s = getComputedStyle(el);
        return { boxShadow: s.boxShadow, outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, borderTopWidth: s.borderTopWidth };
      });
      expect(style.boxShadow, `${name} box-shadow`).toBe('none');
      expect(style.outlineStyle === 'none' || style.outlineWidth === '0px', `${name} outline`).toBe(true);
    }
  });

  test('an invalid email or mobile is explained without calling the server', async ({ page }) => {
    await page.goto('/admin/login');
    for (const bad of ['not-an-email', '12345', '98765432101']) {
      await page.locator('input[name="email"]').fill(bad);
      await page.locator('input[name="password"]').fill('whatever');
      await page.getByTestId('sign-in-submit').click();
      await expect(page.getByText('Enter a valid email or 10-digit mobile number')).toBeVisible();
    }
  });

  test('a wrong password shows one message and keeps what was typed', async ({ page }, testInfo) => {
    await page.goto('/admin/login');
    await settle(page);
    await page.locator('input[name="email"]').fill('owner@demo.test');
    await page.locator('input[name="password"]').fill('wrong-password');
    await page.getByTestId('sign-in-submit').click();

    const alert = page.getByTestId('sign-in-error');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText('Email, mobile number, or password is incorrect');
    await expect(page.locator('input[name="email"]')).toHaveValue('owner@demo.test');
    await expect(page.locator('input[name="password"]')).toHaveValue('wrong-password');
    await shot(page, 'signin-error', testInfo);
  });

  test('show password is a button that swaps its name', async ({ page }) => {
    await page.goto('/admin/login');
    const field = page.locator('input[name="password"]');
    await expect(field).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(field).toHaveAttribute('type', 'text');
    await expect(page.getByRole('button', { name: 'Hide password' })).toBeVisible();
  });

  test('the demo account fills the form and signs in', async ({ page }) => {
    await page.goto('/admin/login');
    await settle(page);
    await page.getByTestId('sign-in-demo').click();
    await expect(page.locator('input[name="email"]')).toHaveValue('owner@demo.test');
    await page.getByTestId('sign-in-submit').click();
    // The demo account is the owner, and owners land in the back office.
    await page.waitForURL('**/admin');
  });

  test('a ?next= pointing off-site is ignored', async ({ page }) => {
    await page.goto('/admin/login?next=//evil.example');
    await page.getByTestId('sign-in-demo').click();
    await page.getByTestId('sign-in-submit').click();
    await page.waitForURL('**/admin');
    expect(new URL(page.url()).hostname).toBe('localhost');
  });
});

// The route guard (src/middleware.ts) decides from the session cookie alone, with no browser: these talk to it over plain HTTP and look at
// the redirect. A cookie that merely LOOKS like a session must never open the staff areas, whatever it is signed with.
function readEnvFiles(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const file of ['.env', '.env.local']) {
    const full = path.join(process.cwd(), file);
    if (!fs.existsSync(full)) continue;
    for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return out;
}

const b64url = (value: string | Buffer) => Buffer.from(value).toString('base64url');

test.describe('Route guard: forged and anonymous sessions', () => {
  const env = readEnvFiles();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  test.skip(!supabaseUrl || !anonKey, 'needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see .env.example)');
  // Only one viewport: the guard has no layout.
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'laptop', 'HTTP only, no viewport');
  });

  /** The cookie Supabase's server client would read: `sb-<project ref>-auth-token`, the session as base64url JSON. */
  const sessionCookie = (accessToken: string) => {
    const ref = new URL(supabaseUrl!).hostname.split('.')[0];
    const now = Math.floor(Date.now() / 1000);
    const session = {
      access_token: accessToken,
      refresh_token: 'forged-refresh-token',
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: now + 3600,
      user: { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'forged@example.test' },
    };
    return `sb-${ref}-auth-token=base64-${b64url(JSON.stringify(session))}`;
  };

  /** A token in the shape of a staff token, with the project's real key id, signed with nothing but noise. */
  const forgedStaffToken = (header: Record<string, unknown>) => {
    const now = Math.floor(Date.now() / 1000);
    const payload = {
      iss: `${supabaseUrl}/auth/v1`,
      sub: '00000000-0000-4000-8000-000000000001',
      aud: 'authenticated',
      role: 'authenticated',
      exp: now + 3600,
      iat: now,
      is_anonymous: false,
    };
    return `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}.${b64url(Buffer.alloc(64, 7))}`;
  };

  const redirectOf = async (request: import('@playwright/test').APIRequestContext, route: string, cookie?: string) => {
    const response = await request.get(route, { headers: cookie ? { cookie } : {}, maxRedirects: 0 });
    const location = response.headers()['location'];
    return { status: response.status(), to: location ? new URL(location, 'http://localhost') : null };
  };

  const expectToLogin = (result: Awaited<ReturnType<typeof redirectOf>>, login: string, next: string) => {
    expect(result.status, 'a redirect').toBe(307);
    expect(result.to?.pathname).toBe(login);
    expect(result.to?.searchParams.get('next')).toBe(next);
  };

  test('no session at all goes to the sign-in page and remembers where it was going', async ({ request }) => {
    expectToLogin(await redirectOf(request, '/admin/menu?q=dal'), '/admin/login', '/admin/menu?q=dal');
    expectToLogin(await redirectOf(request, '/kitchen'), '/admin/login', '/kitchen');
    expectToLogin(await redirectOf(request, '/platform/customers'), '/platform/login', '/platform/customers');
  });

  test('the sign-in pages are open without a session', async ({ request }) => {
    for (const route of ['/admin/login', '/platform/login', '/admin/forgot-password', '/platform/forgot-password']) {
      expect((await request.get(route, { maxRedirects: 0 })).status(), route).toBe(200);
    }
  });

  test('the demo marker opens the back office and the kitchen, never the company portal', async ({ request }) => {
    expect((await request.get('/admin', { headers: { cookie: 'rm-demo=1' }, maxRedirects: 0 })).status()).toBe(200);
    expect((await request.get('/kitchen', { headers: { cookie: 'rm-demo=1' }, maxRedirects: 0 })).status()).toBe(200);
    expectToLogin(await redirectOf(request, '/platform', 'rm-demo=1'), '/platform/login', '/platform');
  });

  test('a forged session cookie signed with noise (the real key id) is sent to sign in', async ({ request }) => {
    let kid = '00000000-0000-4000-8000-0000000000aa';
    const keys = await request.get(`${supabaseUrl}/auth/v1/.well-known/jwks.json`).then((r) => r.json()).catch(() => null);
    if (keys?.keys?.[0]?.kid) kid = keys.keys[0].kid;
    const cookie = sessionCookie(forgedStaffToken({ alg: 'ES256', typ: 'JWT', kid }));
    expectToLogin(await redirectOf(request, '/admin', cookie), '/admin/login', '/admin');
    expectToLogin(await redirectOf(request, '/kitchen', cookie), '/admin/login', '/kitchen');
    expectToLogin(await redirectOf(request, '/platform', cookie), '/platform/login', '/platform');
  });

  test('a forged symmetric (HS256) session cookie is sent to sign in', async ({ request }) => {
    const cookie = sessionCookie(forgedStaffToken({ alg: 'HS256', typ: 'JWT' }));
    expectToLogin(await redirectOf(request, '/admin/orders', cookie), '/admin/login', '/admin/orders');
    expectToLogin(await redirectOf(request, '/platform', cookie), '/platform/login', '/platform');
  });

  test('a session cookie holding only the public anon key is sent to sign in', async ({ request }) => {
    const cookie = sessionCookie(anonKey!);
    expectToLogin(await redirectOf(request, '/admin', cookie), '/admin/login', '/admin');
    expectToLogin(await redirectOf(request, '/kitchen', cookie), '/admin/login', '/kitchen');
    expectToLogin(await redirectOf(request, '/platform', cookie), '/platform/login', '/platform');
  });

  test('a cookie that is not even a token is sent to sign in', async ({ request }) => {
    const cookie = sessionCookie('not-a-jwt');
    expectToLogin(await redirectOf(request, '/admin', cookie), '/admin/login', '/admin');
  });
});
