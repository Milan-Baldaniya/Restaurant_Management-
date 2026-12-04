# Automatic translation

An owner writes a dish, category or offer **once**, in the language they like. The other languages are filled in by a background worker and stored in the database, so a guest's phone only ever reads finished text. It is free to run: the engines below have free allowances and nothing is sold per translation.

## What the owner sees

- In the dish, category and offer editors, **any one language is enough**. The other tabs are marked *Auto-translated*, *Translating…* or *Could not translate*. (While no engine key is set, the editors behave as before and English is required.)
- Text the owner **wrote or edited is never overwritten**. Clearing a tab hands it back to the machine.
- If the owner changes the source text, the old automatic translation is **hidden at once** and a new one is queued. Guests then read the original text, never an out-of-date translation (a stale "contains nuts" is worse than a missing one).
- Menu page, **Translate missing languages** queues every gap and every failed translation (also used for menus saved before this feature).

## Shared translation memory (a text is translated once, for everyone)

Restaurant A saves "Dabeli": an engine translates it and the answer is remembered. Restaurant B saves "Dabeli": the database finds it while saving, so Hindi and Gujarati are already there when the save returns. No queue, no wait, no engine call, and nothing counted against anybody's free allowance.

For every language a save needs, the lookup runs in this order:

1. **What company staff wrote or corrected** (`origin = 'staff'`), then
2. **What an engine made earlier for any restaurant** (`origin = 'engine'`), then
3. only if neither exists, the worker asks an engine (and the answer is remembered).

Both live in one table, `translation_memory`, keyed by source language, target language and the tidied text (`app.tr_norm`: lower case, one space between words, curly quotes straightened). A staff entry replaces an engine one. **Correcting an entry refreshes** every automatic translation that was made from the old wording, in every restaurant; an owner's own translation is never touched.

Rules that keep sharing safe:

- **Only machine results that passed the checks, and text company staff wrote, enter the memory.** Text an owner wrote is never remembered, so one owner cannot put words into another's menu.
- **Only short texts** (120 characters or fewer: names, categories, allergen phrases, offer titles). Long descriptions are almost always unique and would only fill the database.
- **Exact match on the whole text.** "Kutchi Dabeli" is not "Dabeli". The memory does *not* look inside sentences: a glossary entry for "Contains nuts" does not protect the word "nuts" inside a longer description.
- A remembered text is used only where it **fits the column** it lands in (60 characters for a category, 80 for a dish name).
- Where it runs: in the save trigger (instant), and in `operator_translation_claim` for texts that were queued before the memory had them. The first answer stays; it never replaces a staff entry or an earlier answer.

**Starting glossary.** The migration seeds 33 entries (English to Hindi, Gujarati, Marathi: Starters, Main course, Contains nuts / dairy / gluten, Chef's special, Today's special, Veg, Non-veg, Jain). They exist because a first quality check showed the engine turning "Starters" into "those who start" and "Contains nuts" into almonds only (Gujarati) or peanuts only (Marathi). They are **used from the start but marked not checked**: a native speaker confirms or corrects each one in the company portal, **Translations** (`/platform/translations`), most-used first. I wrote that wording; no native speaker has seen it yet.

The portal page also shows how many times the memory was reused and how many characters that spared the free allowance. Reuse is counted in `translation_memory.uses`. Database functions for it: `platform_translation_memory` (list), `platform_translation_memory_save` / `_verify` / `_delete` (company staff only), `operator_translation_memory_save` (server only, e.g. to load a glossary a native speaker prepared).

## How it works

| Piece | Where |
|---|---|
| Who wrote each text, and the fingerprint of the source it was made from | table `content_translations` (one row per item, field, language) |
| What was already translated, for every restaurant | table `translation_memory` (see above) |
| The translated text guests read | `translations` jsonb on `categories`, `menu_items`, `offers` (unchanged; `app.i18n` serves **every** language key) |
| Queueing, filling known texts from the memory, hiding stale text, picking the source language | trigger `app.queue_translations` on those three tables |
| The worker's database calls (service role only) | `operator_translation_claim`, `_apply`, `_fail`, `_retry` |
| The worker | `src/lib/translate/run.ts`, started by `POST /api/admin/translate` after a save and by `GET /api/translate/run` (daily Vercel cron in `vercel.json`) |
| Engines | `src/lib/translate/engines/` (Azure, Cloudflare). A new engine is one file implementing `Engine`. |
| Result checks | `src/lib/translate/validate.ts`: right script, same numbers, fits the column; a bad result is never stored |
| Migrations | `supabase/migrations/20261205120000_auto_translation.sql`, `20261206120000_translation_memory.sql` |

**Source language.** English if the owner wrote English; otherwise the language they wrote in. If only Gujarati is filled in, the empty English column temporarily holds the Gujarati text (it cannot be empty), English is queued, and the worker later replaces it with real English. The other languages are made from the owner's text. Languages are plain codes (`hi`, `gu`, `mr`, `ta`, ...): nothing in the database or the worker names a fixed set. A restaurant may enable up to 12 (`restaurants.enabled_locales`).

**Safety rules.** A result is applied only if the row is still a machine one this worker holds *and* the source text is still the one that was translated. Each restaurant may have 100,000 characters translated per day (`app.translation_daily_cap()`), so one restaurant cannot use up the free allowance of the rest. Failures retry with a growing wait, then stop as *failed*; an engine whose daily allowance is used up is retried an hour later without counting as a failure.

## Switching it on (free)

Set at least one engine on the server (Vercel project settings, and `.env.local` for local work), then redeploy:

| Engine | Needs | Free allowance | Notes |
|---|---|---|---|
| Cloudflare Workers AI | `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` (permissions *Workers AI - Read* and *Workers AI - Edit*) | 10,000 neurons a day | No card needed to make the account. IndicTrans2 for English to Indian languages; M2M100 for the rest. |
| Azure Translator | `AZURE_TRANSLATOR_KEY`, `AZURE_TRANSLATOR_REGION` (optional `AZURE_TRANSLATOR_ENDPOINT`) | 2 million characters a month (F0) | Any language to any language; an Azure account asks for a card. |

Also set `CRON_SECRET` (any long random string) so the daily sweep is allowed to run. `TRANSLATE_ENGINES=cloudflare,azure` sets the order (default `azure,cloudflare`; a missing key just drops that engine). `TRANSLATE_ENABLED=false` switches everything off.

**Check the quality before relying on it:** `npm run translate:check` translates 12 real menu strings (dishes, a description, categories, an offer, allergen words) into Hindi, Gujarati and Marathi and prints them, so a native speaker can mark each Good / Awkward / Wrong. Do this once per engine. First run (Cloudflare Workers AI, 2026-12-04, read by the developer, not a native speaker): dish names stayed as names (Paneer Tikka, Pav Bhaji, Masala Dosa) and full sentences read naturally, but short texts without context went wrong: "Starters" became "those who start" in all three languages, and "Contains nuts" became almonds only in Gujarati and peanuts only in Marathi. That is what the starting glossary (above) fixes. A native speaker has still not reviewed the output.

## Limits to know

- The guest screens still offer English, Hindi and Gujarati only (the rest of the interface is translated in those three). The database and worker already handle any other language; showing one to guests also needs its interface text and font, which is a separate step.
- Free allowances are for launch: 10,000 Cloudflare neurons is roughly 400 menu items into eight languages a day (a research estimate, not measured here). Past that, add Azure or a paid engine; the worker is unchanged. The shared memory stretches this: a name or category that any restaurant already had translated costs nothing. How much it saves has not been measured; the portal shows the real count.
- A wrong machine translation that spreads through the memory is fixed in one place (correct the entry in the portal and every automatic copy is refreshed). Deleting an entry only stops future reuse; texts already stored in menus stay as they are.
- Capital letters are ignored when matching, so "STARTERS" gets the wording first stored for "Starters". For languages with capital letters this can differ in case from what the engine would have returned; for Indian scripts it does not matter.
- Dish names are translated like any text. An engine may change a name an owner wants kept; the owner corrects it and the correction is protected.
- Hindi and Gujarati interface strings written for this feature are machine-written and need a native-speaker review.

## Tests

`npm run test:unit` (engines, checks, worker loop with fakes) and `npm run test:db` (`tests/db/translation.test.mjs`: the rules above against the real database in the throwaway restaurants `e2e-i18n` and `e2e-cafe`, including the real worker loop with a fake engine, the shared memory between two restaurants, and who may call what; it needs the `platform` fixture for the company-staff checks).

**The memory is shared by every restaurant, so a test must never leave a fake behind.** Every text the database tests write carries a per-run tag, and a cleanup removes what the run taught the memory. The fake engines (database tests and the fake-Azure Playwright test) also translate the test restaurant's untagged sample dishes ("Butter Naan"); their answers carry marks (`हि `, `ગુ `, `मरा `, `EN `) and the cleanup removes entries with those marks. If a run is killed before its cleanup, delete `translation_memory` rows whose `text` starts with those marks.

**The browser tests never reach a real engine.** Next loads `.env.local`, so once a Cloudflare key is there, a test server would translate every dish the tests save (spending the free allowance and teaching the shared memory the tests' text; this happened once, 28 entries in 15 seconds, and was cleaned up). `playwright.config.ts` therefore starts its server with `TRANSLATE_ENABLED=false`. The one test that exercises translation (`live-translation.spec.ts`) starts its own server against a fake engine, as described above.

The whole chain through the real screens (save, queue, route, worker, engine, check, store, guest) is `tests/e2e/live-translation.spec.ts`, with a fake Azure server standing in for the engine. It skips itself unless the app was started against that fake:

```
AZURE_TRANSLATOR_KEY=e2e-fake AZURE_TRANSLATOR_ENDPOINT=http://127.0.0.1:3199 TRANSLATE_ENGINES=azure npx next start -p 3150
PW_PORT=3150 PW_FAKE_TRANSLATE=1 npx playwright test tests/e2e/live-translation.spec.ts --project=laptop
```

Not tested: a real engine (no key was available) and the background step on Vercel itself (`after()` in `/api/admin/translate`); both need the first real deploy with a key.
