import type { Locator, Page } from '@playwright/test';

/**
 * The app's dropdown (AppSelect) is a Material 3 menu, not a native <select>, so `selectOption` does not exist for it. The field
 * carries the test id, shows its value in `data-value`, and opens a `role="listbox"` whose rows are `role="option"` with their own
 * `data-value`. These helpers do what a person does: open it, look, pick.
 */
type Scope = Page | Locator;

const pageOf = (scope: Scope): Page => (typeof (scope as Locator).page === 'function' ? (scope as Locator).page() : (scope as Page));

/** Opens the field with this test id and returns its listbox (the menu is drawn into the page or the nearest dialog, not inside the field). */
export async function openSelect(scope: Scope, testId: string): Promise<Locator> {
  const field = scope.getByTestId(testId);
  await field.click();
  const listId = await field.getAttribute('aria-controls');
  const list = pageOf(scope).locator(`[id="${listId}"]`);
  await list.waitFor({ state: 'visible' });
  return list;
}

/** Closes an open menu and leaves the field focused (Escape), so a dialog behind it stays open. */
export async function closeSelect(page: Page) {
  await page.keyboard.press('Escape');
}

/**
 * Picks an option of the dropdown with this test id. `option` is the option's value (as `selectOption('upi')` took it) or, as
 * `{ label }`, its visible name. A plain string that matches no value is tried as a name.
 */
export async function chooseOption(scope: Scope, testId: string, option: string | { label: string }) {
  const list = await openSelect(scope, testId);
  const byName = typeof option === 'string' ? list.getByRole('option', { name: option }) : list.getByRole('option', { name: option.label, exact: true });
  const byValue = typeof option === 'string' ? list.locator(`[role="option"][data-value="${option.replace(/"/g, '\\"')}"]`) : null;
  const target = byValue && (await byValue.count()) > 0 ? byValue : byName.first();
  await target.click();
  await list.waitFor({ state: 'detached' });
}
