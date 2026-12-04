# Automatic translation

An owner writes a dish, category or offer **once**, in the language they like. The other languages are filled in by a background worker and stored in the database, so a guest's phone only ever reads finished text. It is free to run: the engines below have free allowances and nothing is sold per translation.

## What the owner sees

- In the dish, category and offer editors, **any one language is enough**. The other tabs are marked *Auto-translated*, *Translating…* or *Could not translate*. (While no engine key is set, the editors behave as before and English is required.)
- Text the owner **wrote or edited is never overwritten**. Clearing a tab hands it back to the machine.
- If the owner changes the source text, the old automatic translation is **hidden at once** and a new one is queued. Guests then read the original text, never an out-of-date translation (a stale "contains nuts" is worse than a missing one).
- Menu page, **Translate missing languages** queues every gap and every failed translation (also used for menus saved before this feature).

## How it works

| Piece | Where |
|---|---|
| Who wrote each text, and the fingerprint of the source it was made from | table `content_translations` (one row per item, field, language) |
| The translated text guests read | `translations` jsonb on `categories`, `menu_items`, `offers` (unchanged; `app.i18n` serves **every** language key) |
| Queueing, hiding stale text, picking the source language | trigger `app.queue_translations` on those three tables |
| The worker's database calls (service role only) | `operator_translation_claim`, `_apply`, `_fail`, `_retry` |
| The worker | `src/lib/translate/run.ts`, started by `POST /api/admin/translate` after a save and by `GET /api/translate/run` (daily Vercel cron in `vercel.json`) |
| Engines | `src/lib/translate/engines/` (Azure, Cloudflare). A new engine is one file implementing `Engine`. |
| Result checks | `src/lib/translate/validate.ts`: right script, same numbers, fits the column; a bad result is never stored |
| Migration | `supabase/migrations/20261205120000_auto_translation.sql` |

**Source language.** English if the owner wrote English; otherwise the language they wrote in. If only Gujarati is filled in, the empty English column temporarily holds the Gujarati text (it cannot be empty), English is queued, and the worker later replaces it with real English. The other languages are made from the owner's text. Languages are plain codes (`hi`, `gu`, `mr`, `ta`, ...): nothing in the database or the worker names a fixed set. A restaurant may enable up to 12 (`restaurants.enabled_locales`).

**Safety rules.** A result is applied only if the row is still a machine one this worker holds *and* the source text is still the one that was translated. Each restaurant may have 100,000 characters translated per day (`app.translation_daily_cap()`), so one restaurant cannot use up the free allowance of the rest. Failures retry with a growing wait, then stop as *failed*; an engine whose daily allowance is used up is retried an hour later without counting as a failure.

## Switching it on (free)

Set at least one engine on the server (Vercel project settings, and `.env.local` for local work), then redeploy:

| Engine | Needs | Free allowance | Notes |
|---|---|---|---|
| Cloudflare Workers AI | `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` (permissions *Workers AI - Read* and *Workers AI - Edit*) | 10,000 neurons a day | No card needed to make the account. IndicTrans2 for English to Indian languages; M2M100 for the rest. |
| Azure Translator | `AZURE_TRANSLATOR_KEY`, `AZURE_TRANSLATOR_REGION` (optional `AZURE_TRANSLATOR_ENDPOINT`) | 2 million characters a month (F0) | Any language to any language; an Azure account asks for a card. |

Also set `CRON_SECRET` (any long random string) so the daily sweep is allowed to run. `TRANSLATE_ENGINES=cloudflare,azure` sets the order (default `azure,cloudflare`; a missing key just drops that engine). `TRANSLATE_ENABLED=false` switches everything off.

**Check the quality before relying on it:** `npm run translate:check` translates 12 real menu strings (dishes, a description, categories, an offer, allergen words) into Hindi, Gujarati and Marathi and prints them, so a native speaker can mark each Good / Awkward / Wrong. Do this once per engine. Nobody has measured Gujarati *dish-name* quality; the engines' general scores are close.

## Limits to know

- The guest screens still offer English, Hindi and Gujarati only (the rest of the interface is translated in those three). The database and worker already handle any other language; showing one to guests also needs its interface text and font, which is a separate step.
- Free allowances are for launch: 10,000 Cloudflare neurons is roughly 400 menu items into eight languages a day (a research estimate, not measured here). Past that, add Azure or a paid engine; the worker is unchanged.
- Dish names are translated like any text. An engine may change a name an owner wants kept; the owner corrects it and the correction is protected.
- Hindi and Gujarati interface strings written for this feature are machine-written and need a native-speaker review.

## Tests

`npm run test:unit` (engines, checks, worker loop with fakes) and `npm run test:db` (`tests/db/translation.test.mjs`: the rules above against the real database in the throwaway restaurant `e2e-i18n`, including the real worker loop with a fake engine).

The whole chain through the real screens (save, queue, route, worker, engine, check, store, guest) is `tests/e2e/live-translation.spec.ts`, with a fake Azure server standing in for the engine. It skips itself unless the app was started against that fake:

```
AZURE_TRANSLATOR_KEY=e2e-fake AZURE_TRANSLATOR_ENDPOINT=http://127.0.0.1:3199 TRANSLATE_ENGINES=azure npx next start -p 3150
PW_PORT=3150 PW_FAKE_TRANSLATE=1 npx playwright test tests/e2e/live-translation.spec.ts --project=laptop
```

Not tested: a real engine (no key was available) and the background step on Vercel itself (`after()` in `/api/admin/translate`); both need the first real deploy with a key.
