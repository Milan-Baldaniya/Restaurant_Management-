import type { Page } from '@playwright/test';

export type DemoRole = 'owner' | 'manager' | 'kitchen' | 'waiter';

const EMAIL: Record<DemoRole, string> = {
  owner: 'owner@demo.test',
  manager: 'rahul@demo.test',
  kitchen: 'kitchen@demo.test',
  waiter: 'dev@demo.test',
};

/** The marker the real demo sign-in leaves for the server's route guard (see src/middleware.ts). */
const markDemoVisit = (page: Page) => page.context().addCookies([{ name: 'rm-demo', value: '1', domain: 'localhost', path: '/' }]);

/** Starts the page already signed in as a demo staff member, the way the sign-in form leaves the browser. */
export async function signInAs(page: Page, role: DemoRole = 'owner') {
  await markDemoVisit(page);
  await page.addInitScript(
    ({ email, role }) =>
      window.localStorage.setItem('rm:v1:demo-session', JSON.stringify({ userId: `demo-${role}`, email, role, restaurantId: 'demo-restaurant', isDemo: true })),
    { email: EMAIL[role], role },
  );
}

/** Signs in once for the current page only (no init script), so signing out really ends the session. */
export async function signInOnce(page: Page, role: DemoRole = 'owner') {
  await markDemoVisit(page);
  await page.goto('/admin/login');
  await page.evaluate(
    ({ email, role }) =>
      window.localStorage.setItem('rm:v1:demo-session', JSON.stringify({ userId: `demo-${role}`, email, role, restaurantId: 'demo-restaurant', isDemo: true })),
    { email: EMAIL[role], role },
  );
}

/** Signs out of the back office the way a person does: from the account menu, or from "More" on a phone (which has no account menu). */
export async function signOutViaUi(page: Page) {
  const account = page.getByTestId("account-menu");
  // Wait for the page to show one of the two ways out before choosing (isVisible() does not wait, and a slow render looked like a phone).
  await account.or(page.getByRole("link", { name: "More" })).first().waitFor();
  if (await account.isVisible()) {
    await account.click();
    await page.getByRole("menuitem", { name: /sign out/i }).click();
    return;
  }
  await page.getByRole("link", { name: "More" }).click();
  await page.getByTestId("sign-out").click();
}
