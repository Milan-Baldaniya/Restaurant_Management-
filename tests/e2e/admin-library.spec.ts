// The ready-made picture library in the dish editor (docs/menu/CONTRACT-E.md lane E4, docs/12-food-image-library.md), end to end against the demo restaurant: the
// photo section suggests the library pictures that match the name AND exist, "Browse pictures" lists the ones that exist by group, choosing sets the dish's picture at once,
// Save keeps the in-app path in the demo (the live copy into the restaurant's own folder is the lead's check against the real storage), the owner's own photo replaces a
// library choice, and it all holds in Hindi and Gujarati, at 44 px and under axe in light and dark.
//
// The pictures that exist are read from public/food-library/manifest.json, so these specs keep passing as the owner adds pictures: the dish they rely on is masala_dosa
// (the first picture), and a spec that needs a dish WITHOUT a picture picks one the manifest does not list. Written against the real markup; not run by its author.
import fs from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import { test, expect, type Locator, type Page } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, seriousViolations, settle, setTheme, smallTouchTargets, waitForMode, watchErrors, type Lang } from './helpers/app';
import { signInAs } from './helpers/staff';
import { chooseOption } from './helpers/select';
import { FOOD_LIBRARY } from '../../src/lib/food-library/catalog';
import { adminLibraryMessages } from '../../src/i18n/messages/modules/adminLibrary';

// ── What exists ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const MANIFEST = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/food-library/manifest.json'), 'utf8')) as { entries: { key: string }[] };
const PICTURES = MANIFEST.entries.map((entry) => entry.key).filter((key) => FOOD_LIBRARY.some((dish) => dish.key === key));
const dishOf = (key: string) => FOOD_LIBRARY.find((dish) => dish.key === key)!;
const DOSA = dishOf('masala_dosa');
const HAS_DOSA = PICTURES.includes('masala_dosa');
/** A catalogue dish the owner may type that has no picture (the first of these the manifest does not list), or null once every one of them has one. */
const NO_PICTURE = ['pani_puri', 'gulab_jamun', 'chicken_biryani', 'sweet_lassi'].map(dishOf).find((dish) => dish && !PICTURES.includes(dish.key)) ?? null;

const say = (lang: Lang) => adminLibraryMessages[lang];
const suggestionText = (lang: Lang) => say(lang).suggest.use.replace('{name}', DOSA.name[lang]);

// ── A real PNG to upload (the dropzone decodes it, so it must be a valid image) ────────────────────────────────────────────────
function crc32(buf: Buffer): number {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const head = Buffer.alloc(4);
  head.writeUInt32BE(data.length);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(body));
  return Buffer.concat([head, body, tail]);
}
function samplePng(width = 160, height = 120): Buffer {
  const stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * stride + 1 + x * 3;
      raw[i] = 190 + Math.round((x / width) * 50);
      raw[i + 1] = 110 + Math.round((y / height) * 60);
      raw[i + 2] = 60;
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const ownPhoto = () => ({ name: 'dosa.png', mimeType: 'image/png', buffer: samplePng() });

// ── Helpers ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
test.describe.configure({ timeout: 90_000 });

test.beforeEach(async ({ page }) => {
  await signInAs(page, 'owner');
});

/** Opens the back office menu and its "Add dish" form (the only dialog open), in the given language. */
async function openEditor(page: Page, lang?: Lang): Promise<Locator> {
  await page.goto(lang ? `/admin/menu?lang=${lang}` : '/admin/menu');
  await expect(page.getByTestId('add-dish')).toBeVisible({ timeout: 30_000 });
  await settle(page);
  await page.getByTestId('add-dish').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('#dish-name')).toBeVisible();
  return dialog;
}

/** The field the name is typed in (it follows the language tab that is open). */
const nameField = (dialog: Locator) => dialog.locator('#dish-name');

/** True once a picture has really loaded (a plate that fell back to its icon, or a broken file, is not loaded). */
async function expectPictureLoaded(holder: Locator) {
  const img = holder.locator('img');
  await img.scrollIntoViewIfNeeded();
  await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0)).toBe(true);
}

/** Every dish the demo database holds, as the page stored it. */
type DemoDish = { id: string; name: string | undefined; imageUrl: string | null };
const demoDishes = (page: Page): Promise<DemoDish[]> =>
  page.evaluate((): DemoDish[] => {
    const db = JSON.parse(window.localStorage.getItem('rm:v1:demo-db') ?? 'null');
    return (db?.menu ?? []).flatMap((category: any) => category.items).map((dish: any) => ({ id: dish.id, name: dish.name?.en, imageUrl: dish.imageUrl }));
  });

/** Everything a screen must hold at every width and language: no sideways scroll, no control under 44px (the photo box's real file input is a hidden 1px one). */
async function expectLayoutHolds(page: Page, label: string) {
  await expectNoHorizontalOverflow(page);
  const small = (await smallTouchTargets(page)).filter((c) => !(c.tag === 'input' && c.w <= 1 && c.h <= 1));
  expect(small, `controls under 44px: ${label}`).toEqual([]);
}

/** Saves a ready dish typed as "Dosa" in the first category and waits until the demo has it. */
async function saveDish(page: Page, dialog: Locator) {
  await dialog.getByLabel('Price').fill('120');
  await chooseOption(dialog, 'dish-category', { label: 'Starters' });
  await dialog.getByTestId('dish-save').click();
  await expect(page.getByTestId('snackbar')).toContainText('Dosa added');
  await expect(dialog).toHaveCount(0);
}

// ── Suggestions ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
test.describe('Suggestions from the name', () => {
  test('typing a dish name offers the matching picture in a plate, one tap uses it, and the demo keeps the in-app path', async ({ page }) => {
    test.skip(!HAS_DOSA, 'needs the Masala dosa picture');
    const errors = watchErrors(page);
    const dialog = await openEditor(page);

    // Before anything is typed: no suggestion, the Browse button, and the note that these are illustrations.
    await expect(dialog.getByTestId('library-suggestions')).toHaveCount(0);
    await expect(dialog.getByTestId('library-browse')).toBeVisible();
    await expect(dialog.getByTestId('library-editor-note')).toContainText('illustrations');
    await expect(dialog.getByTestId('library-chosen')).toHaveCount(0);

    await nameField(dialog).fill('Dosa');
    const suggestion = dialog.getByTestId('library-suggestion-masala_dosa');
    await expect(suggestion).toBeVisible();
    await expect(suggestion).toHaveText(`Use the ${DOSA.name.en} picture?`);
    await expect(suggestion.getByTestId('plate')).toHaveAttribute('data-plate', 'photo');
    await expect(suggestion.locator('img')).toHaveAttribute('src', /\/food-library\/masala_dosa\.webp$/);
    await expectPictureLoaded(suggestion);
    // Only pictures that exist are suggested: "dosa" also names other dishes of the catalogue, which have no picture.
    await expect(dialog.locator('[data-testid^="library-suggestion-"]')).toHaveCount(Math.min(3, PICTURES.filter((key) => /dosa/.test(key)).length));

    // One tap: the picture is chosen at once and shown as a plate; the suggestion is gone and focus follows it.
    await suggestion.click();
    const chosen = dialog.getByTestId('library-chosen');
    await expect(chosen).toBeVisible();
    await expect(chosen).toHaveAttribute('data-key', 'masala_dosa');
    await expect(chosen).toContainText(DOSA.name.en);
    await expect(chosen).toContainText('Ready-made picture');
    await expect(chosen).toBeFocused();
    await expect(chosen.locator('img')).toHaveAttribute('src', /\/food-library\/masala_dosa\.webp$/);
    await expect(dialog.getByTestId('library-suggestions')).toHaveCount(0);
    // The upload box is for the owner's own photo only: it shows no preview of a library picture.
    await expect(dialog.getByTestId('dropzone-preview')).toHaveCount(0);
    await expect(dialog.getByTestId('library-editor-note')).toBeVisible();

    await saveDish(page, dialog);
    // The demo has no storage to copy to, so the dish keeps the in-app path (the guest menu recognises it as an illustration).
    const saved = (await demoDishes(page)).filter((dish) => dish.name === 'Dosa');
    expect(saved.map((dish) => dish.imageUrl)).toEqual(['/food-library/masala_dosa.webp']);
    const row = page.getByTestId(/^dish-row-/).filter({ hasText: 'Dosa' });
    await expect(row.locator('[data-testid^="thumb-"]')).toHaveAttribute('src', /masala_dosa\.webp/);

    // Opening the dish again shows the picture as chosen, and does not suggest it a second time.
    await page.getByTestId(`edit-${saved[0].id}`).click();
    const editor = page.getByRole('dialog');
    await expect(editor.getByTestId('library-chosen')).toContainText(DOSA.name.en);
    await expect(editor.getByTestId('library-suggestions')).toHaveCount(0);
    await expect(editor.getByTestId('dropzone-preview')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('a name in Hindi, in Gujarati, or in Hinglish finds the same picture', async ({ page }) => {
    test.skip(!HAS_DOSA, 'needs the Masala dosa picture');
    const dialog = await openEditor(page);
    for (const [tab, text] of [
      ['हिन्दी', DOSA.name.hi],
      ['ગુજરાતી', DOSA.name.gu],
    ] as const) {
      await dialog.getByRole('tab', { name: tab }).click();
      await nameField(dialog).fill(text);
      await expect(dialog.getByTestId('library-suggestion-masala_dosa'), `${tab} name ${text}`).toBeVisible();
      await nameField(dialog).fill('');
      await expect(dialog.getByTestId('library-suggestions')).toHaveCount(0);
    }
    await dialog.getByRole('tab', { name: 'English' }).click();
    await nameField(dialog).fill('masaladosa');
    await expect(dialog.getByTestId('library-suggestion-masala_dosa')).toBeVisible();
  });

  test('a dish without a picture, and a name that is not on the list, suggest nothing; Browse is still there', async ({ page }) => {
    const dialog = await openEditor(page);
    if (NO_PICTURE) {
      await nameField(dialog).fill(NO_PICTURE.name.en);
      // Give the suggestions time to appear if they were going to.
      await settle(page);
      await expect(dialog.getByTestId('library-suggestions'), `${NO_PICTURE.name.en} has no picture yet`).toHaveCount(0);
    }
    await nameField(dialog).fill('Zzyzx special');
    await settle(page);
    await expect(dialog.getByTestId('library-suggestions')).toHaveCount(0);
    await expect(dialog.getByTestId('library-browse')).toBeVisible();
    await expect(dialog.getByTestId('library-editor-note')).toBeVisible();
  });

  test('what the manifest lists decides: with no pictures nothing is suggested, and a manifest that cannot be read changes nothing else', async ({ page }) => {
    await page.route('**/food-library/manifest.json', (route) => route.fulfill({ json: { version: 1, generatedAt: '2026-12-09T00:00:00.000Z', entries: [] } }));
    const dialog = await openEditor(page);
    await nameField(dialog).fill('Dosa');
    await settle(page);
    await expect(dialog.getByTestId('library-suggestions')).toHaveCount(0);
    await dialog.getByTestId('library-browse').click();
    const browse = page.getByTestId('library-dialog');
    await expect(browse.getByTestId('library-empty')).toHaveText(say('en').dialog.emptyNone);
    await expect(browse.locator('[data-testid^="library-pick-"]')).toHaveCount(0);
    await expect(browse.getByTestId('library-count')).toHaveText('0 pictures');
    await browse.getByTestId('library-close').click();
    await expect(browse).toHaveCount(0);

    // A manifest that fails to load (offline, a missing file) is the same: no pictures, and the form still works.
    await page.unroute('**/food-library/manifest.json');
    await page.route('**/food-library/manifest.json', (route) => route.abort());
    const second = await openEditor(page);
    await nameField(second).fill('Dosa');
    await settle(page);
    await expect(second.getByTestId('library-suggestions')).toHaveCount(0);
    await expect(second.getByTestId('library-browse')).toBeVisible();
  });
});

// ── Browse ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
test.describe('Browse pictures', () => {
  test('lists only the pictures that exist, by group; searches in three languages; choosing sets the picture and closes', async ({ page }) => {
    test.skip(!HAS_DOSA, 'needs the Masala dosa picture');
    const dialog = await openEditor(page);
    await dialog.getByTestId('library-browse').click();
    const browse = page.getByTestId('library-dialog');
    await expect(browse).toBeVisible();
    await expect(browse.getByRole('heading', { name: 'Browse pictures' })).toBeVisible();
    await expect(browse.getByTestId('library-dialog-note')).toContainText('illustrations');

    // Exactly the pictures that exist, none for the 120 dishes the catalogue lists without one.
    await expect(browse.locator('[data-testid^="library-pick-"]')).toHaveCount(PICTURES.length);
    for (const key of PICTURES) await expect(browse.getByTestId(`library-pick-${key}`)).toBeVisible();
    await expect(browse.getByTestId('library-count')).toHaveText(PICTURES.length === 1 ? '1 picture' : `${PICTURES.length} pictures`);
    // Only the groups that have a picture are drawn, and the dish sits in its own group.
    const groups = new Set(PICTURES.map((key) => dishOf(key).group));
    await expect(browse.locator('[data-testid^="library-group-"]')).toHaveCount(groups.size);
    await expect(browse.getByTestId(`library-group-${DOSA.group}`).getByTestId('library-pick-masala_dosa')).toBeVisible();
    await expect(browse.getByTestId(`library-group-${DOSA.group}`).getByRole('heading')).toHaveText(say('en').group.southIndian);
    await expect(browse.getByTestId('library-pick-masala_dosa')).toContainText(DOSA.name.en);
    await expectPictureLoaded(browse.getByTestId('library-pick-masala_dosa'));
    await expect(browse.getByTestId('library-pick-masala_dosa')).toHaveAttribute('aria-pressed', 'false');

    // The search takes a name in any of the three languages (or a spelling variant), and says so when nothing matches.
    const search = browse.getByLabel('Search pictures');
    for (const text of ['dosa', 'masaladosa', DOSA.name.hi, DOSA.name.gu]) {
      await search.fill(text);
      await expect(browse.getByTestId('library-pick-masala_dosa'), text).toBeVisible();
    }
    await search.fill('zzzz');
    await expect(browse.getByTestId('library-empty')).toHaveText('No picture matches “zzzz”. Try another name, or upload your own photo.');
    await expect(browse.locator('[data-testid^="library-pick-"]')).toHaveCount(0);
    await expect(browse.getByTestId('library-count')).toHaveText('0 pictures');
    await search.fill('');
    await expect(browse.locator('[data-testid^="library-pick-"]')).toHaveCount(PICTURES.length);

    // Choosing sets the dish's picture at once and closes the dialog; focus stays in the form.
    await browse.getByTestId('library-pick-masala_dosa').click();
    await expect(browse).toHaveCount(0);
    const chosen = dialog.getByTestId('library-chosen');
    await expect(chosen).toHaveAttribute('data-key', 'masala_dosa');
    await expect(chosen.locator('img')).toHaveAttribute('src', /\/food-library\/masala_dosa\.webp$/);
    expect(await page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null)).toBe(true);

    // Opened again, it marks the chosen picture; closing without choosing changes nothing.
    await dialog.getByTestId('library-browse').click();
    await expect(browse.getByTestId('library-pick-masala_dosa')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect(browse).toHaveCount(0);
    await expect(dialog).toBeVisible();
    await expect(chosen).toHaveAttribute('data-key', 'masala_dosa');
    // What was typed behind the picker is still there after a visit to it.
    await nameField(dialog).fill('Dosa');
    await dialog.getByTestId('library-browse').click();
    await browse.getByTestId('library-close').click();
    await expect(nameField(dialog)).toHaveValue('Dosa');
  });

  test('groups come in the catalogue order and a picture whose file is missing falls back to the plate with the dish\'s icon', async ({ page }) => {
    // A manifest that lists three dishes of three groups (only one of them has its file here).
    await page.route('**/food-library/manifest.json', (route) =>
      route.fulfill({ json: { version: 1, generatedAt: '2026-12-09T00:00:00.000Z', entries: [{ key: 'paneer_tikka', bytes: 1 }, { key: 'masala_dosa', bytes: 1 }, { key: 'dhokla', bytes: 1 }] } }),
    );
    const dialog = await openEditor(page);
    await dialog.getByTestId('library-browse').click();
    const browse = page.getByTestId('library-dialog');
    const groups = await browse.locator('[data-testid^="library-group-"]').evaluateAll((els) => els.map((el) => el.getAttribute('data-testid')));
    expect(groups).toEqual(['library-group-gujarati', 'library-group-north-veg', 'library-group-south-indian']);
    await expect(browse.getByRole('heading', { level: 3 })).toHaveText(['Gujarati', 'Punjabi and North Indian', 'South Indian']);
    if (!PICTURES.includes('dhokla')) {
      // The manifest says it exists but the file is not there: a broken picture is never shown, the plate shows the icon instead.
      await expect(browse.getByTestId('library-pick-dhokla').getByTestId('plate')).toHaveAttribute('data-plate', 'icon');
    }
  });
});

// ── The owner's own photo ──────────────────────────────────────────────────────────────────────────────────────────────────────────
test.describe('The owner\'s own photo', () => {
  test('an own photo replaces a library choice, is not nagged with suggestions, and taking it away brings the suggestion back', async ({ page }) => {
    test.skip(!HAS_DOSA, 'needs the Masala dosa picture');
    const dialog = await openEditor(page);
    await nameField(dialog).fill('Dosa');
    await dialog.getByTestId('library-suggestion-masala_dosa').click();
    await expect(dialog.getByTestId('library-chosen')).toBeVisible();

    await dialog.getByTestId('dropzone-input').setInputFiles(ownPhoto());
    await expect(dialog.getByTestId('dropzone-preview')).toBeVisible();
    await expect(dialog.getByTestId('library-chosen')).toHaveCount(0);
    await expect(dialog.getByTestId('library-suggestions')).toHaveCount(0);
    await expect(dialog.getByTestId('library-browse')).toBeVisible();

    // Saved as the owner's own photo: not a library picture, so the guest menu will not add its note.
    await saveDish(page, dialog);
    const saved = (await demoDishes(page)).filter((dish) => dish.name === 'Dosa');
    expect(saved).toHaveLength(1);
    expect(saved[0].imageUrl).toMatch(/^data:image\//);
    expect(saved[0].imageUrl).not.toMatch(/food-library/);

    // Taking the own photo away brings the suggestion back; choosing the library picture again and removing it leaves the dish without a picture.
    await page.getByTestId(`edit-${saved[0].id}`).click();
    const editor = page.getByRole('dialog');
    await expect(editor.getByTestId('dropzone-preview')).toBeVisible();
    await expect(editor.getByTestId('library-suggestions')).toHaveCount(0);
    await editor.getByTestId('dropzone-remove').click();
    await expect(editor.getByTestId('dropzone-preview')).toHaveCount(0);
    await editor.getByTestId('library-suggestion-masala_dosa').click();
    await expect(editor.getByTestId('library-chosen')).toBeVisible();
    await editor.getByTestId('library-remove').click();
    await expect(editor.getByTestId('library-chosen')).toHaveCount(0);
    await expect(editor.getByTestId('library-suggestion-masala_dosa')).toBeVisible();
    await editor.getByTestId('dish-save').click();
    await expect(editor).toHaveCount(0);
    expect((await demoDishes(page)).filter((dish) => dish.name === 'Dosa').map((dish) => dish.imageUrl)).toEqual([null]);
  });

  test('a library choice replaces an own photo too (the last choice wins)', async ({ page }) => {
    test.skip(!HAS_DOSA, 'needs the Masala dosa picture');
    const dialog = await openEditor(page);
    await dialog.getByTestId('dropzone-input').setInputFiles(ownPhoto());
    await expect(dialog.getByTestId('dropzone-preview')).toBeVisible();
    await dialog.getByTestId('library-browse').click();
    await page.getByTestId('library-pick-masala_dosa').click();
    await expect(dialog.getByTestId('library-chosen')).toHaveAttribute('data-key', 'masala_dosa');
    await expect(dialog.getByTestId('dropzone-preview')).toHaveCount(0);
  });
});

// ── Layout and accessibility ───────────────────────────────────────────────────────────────────────────────────────────────────
test.describe('Layout and accessibility', () => {
  for (const lang of LANGUAGES) {
    test(`the photo section and the Browse dialog hold up in ${lang}`, async ({ page }) => {
      test.skip(!HAS_DOSA, 'needs the Masala dosa picture');
      test.setTimeout(120_000);
      const errors = watchErrors(page);
      const dialog = await openEditor(page, lang);
      await expect(dialog.getByTestId('library-browse')).toContainText(say(lang).browse);
      await expect(dialog.getByTestId('library-editor-note')).toContainText(say(lang).note);
      await expectLayoutHolds(page, `editor ${lang}`);

      // The longest the section gets: a suggestion, then the chosen plate with its note and its upload box.
      await nameField(dialog).fill('Dosa');
      await expect(dialog.getByTestId('library-suggestion-masala_dosa')).toHaveText(suggestionText(lang));
      await dialog.getByTestId('library-suggestion-masala_dosa').scrollIntoViewIfNeeded();
      await expectLayoutHolds(page, `suggestion ${lang}`);
      await dialog.getByTestId('library-suggestion-masala_dosa').click();
      await expect(dialog.getByTestId('library-chosen')).toHaveAttribute('aria-label', say(lang).chosen.label.replace('{name}', DOSA.name[lang]));
      await expect(dialog.getByTestId('library-remove')).toContainText(say(lang).chosen.remove);
      await expectLayoutHolds(page, `chosen ${lang}`);

      await dialog.getByTestId('library-browse').click();
      const browse = page.getByTestId('library-dialog');
      await expect(browse.getByRole('heading', { name: say(lang).dialog.title })).toBeVisible();
      await expect(browse.getByTestId(`library-group-${DOSA.group}`).getByRole('heading')).toHaveText(say(lang).group.southIndian);
      await expect(browse.getByTestId('library-pick-masala_dosa')).toContainText(DOSA.name[lang]);
      await settle(page);
      await expectLayoutHolds(page, `browse ${lang}`);
      await browse.getByLabel(say(lang).dialog.search).fill('zzzz');
      await expect(browse.getByTestId('library-empty')).toHaveText(say(lang).dialog.emptyNoMatch.replace('{query}', 'zzzz'));
      await expectLayoutHolds(page, `browse empty ${lang}`);
      await page.keyboard.press('Escape');
      await expect(browse).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test(`no serious accessibility violations in the photo section and Browse in ${lang} (light and dark)`, async ({ page }) => {
      test.skip(!HAS_DOSA, 'needs the Masala dosa picture');
      test.setTimeout(150_000);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (const appearance of ['light', 'dark'] as const) {
        await setTheme(page, { appearance });
        const dialog = await openEditor(page, lang);
        await waitForMode(page, appearance);
        await nameField(dialog).fill('Dosa');
        await expect(dialog.getByTestId('library-suggestion-masala_dosa')).toBeVisible();
        await settle(page);
        expect(await seriousViolations(page), `suggestion ${lang} ${appearance}`).toEqual([]);

        await dialog.getByTestId('library-suggestion-masala_dosa').click();
        await expect(dialog.getByTestId('library-chosen')).toBeVisible();
        await settle(page);
        expect(await seriousViolations(page), `chosen ${lang} ${appearance}`).toEqual([]);

        await dialog.getByTestId('library-browse').click();
        const browse = page.getByTestId('library-dialog');
        await expect(browse.getByTestId('library-pick-masala_dosa')).toBeVisible();
        await settle(page);
        expect(await seriousViolations(page), `browse ${lang} ${appearance}`).toEqual([]);
        await browse.getByLabel(say(lang).dialog.search).fill('zzzz');
        await expect(browse.getByTestId('library-empty')).toBeVisible();
        expect(await seriousViolations(page), `browse empty ${lang} ${appearance}`).toEqual([]);
      }
    });
  }
});
