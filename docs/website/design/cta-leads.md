# CTA + leads (B-leads): the WhatsApp button, the call-back form, the leads backend and the portal inbox

Built 2026-12-05 (D-22: buttons, form and backend now, the real company numbers LAST). Strings are the approved copy (D-21, `copy-spine.md` "Microcopy kit"); the few new strings are flagged **NEW** and need the owner's nod. The site has its own design language (D-A01) and may take from the product only `@/lib/haptics`, `@/lib/useHaptics`, `@/lib/site`, `@/lib/leads`; the inbox is a NEW Material 3 page in the company portal and no other product page is changed (D-19). Testing follows D-23.

## The flow
1. A visitor taps **WhatsApp par poochiye** (only drawn when a company number is set) -> `https://wa.me/<number>?text=<approved prefill>`; nothing is stored.
2. Or taps **Call-back chahiye** -> a dialog with Naam, Restaurant ka naam, Shehar, Mobile number and an UNTICKED consent box -> `POST /api/leads` -> one row in `platform_leads` -> "Mil gaya. Hum aapko phone karenge." (no time promise).
3. Company staff open **/platform/leads**, see the new request, call or WhatsApp the person, and move it to contacted / converted / spam / archived.
4. A failed send never loses the visitor: when a WhatsApp number exists the dialog offers the same prefilled WhatsApp message (restaurant and city filled in).

## Connecting the numbers (the last step)
Set in the Vercel project (Production), then redeploy: `NEXT_PUBLIC_CONTACT_WHATSAPP` (an Indian mobile, any usual writing: `98765 43210`, `+91 98765 43210`), `NEXT_PUBLIC_CONTACT_PHONE`, `NEXT_PUBLIC_CONTACT_EMAIL`. They are read in `src/lib/site.ts` (`CONTACT`): a missing or malformed value is `null` and the thing that needs it is not drawn (never a broken link). The hidden lab previews a number without the setting: `/lab/cta?wa=919876543210`. Server-only: `LEADS_SECRET` is optional (signs form tokens and keys the address hash; when absent it is derived from `SUPABASE_SERVICE_ROLE_KEY`); **`CRON_SECRET` is REQUIRED for the weekly purge** (the same variable the translation cron uses): without it `/api/leads/purge` answers 503 `not-configured` (and logs it) and nothing is ever deleted, while the form's notice promises 12 months. Check that it is set in Vercel (Production) before launch.

## Database (`supabase/migrations/20261207120000_platform_leads.sql`, additive)
- Table `public.platform_leads`: id, created_at, updated_at, name (<= 80), restaurant (<= 120), city (<= 60), phone (10 digits), source (`callback-form`), locale (`hi-Latn`), consent_at, consent_version, ip_hash (HMAC of the IP, never the IP), status (`new` | `contacted` | `converted` | `spam` | `archived`), notes (<= 2000), contacted_at, repeat_count, converted_restaurant_id. RLS on, no policy, all rights revoked from `anon` and `authenticated`: the table is reachable only through the functions below.
- `operator_lead_submit(p_payload jsonb, p_ip_hash text) -> jsonb` (service role only; payload `{ name, restaurant, city, mobile (10 digits), consent: true, consentVersion, source?, locale? }`): validates again, throttles (3 new leads per IP hash per hour, 60 in all per hour: errors `too-many`, `busy`), merges a repeat of the same number within 24 hours into the open lead (`repeat_count + 1`, same answer to the visitor, so the form cannot be used to ask "is this number known?"), else inserts. Returns `{ "id", "duplicate" }`.
- `platform_leads(p_filters jsonb) -> { total, rows[], stats }` and `platform_lead_set_status(p_id, p_status, p_notes) -> row` (a null status keeps the state, a null notes keeps the notes, so a notes-only save never undoes a change someone else just made; company staff, `app.require_platform()`; a restaurant owner gets `forbidden`). Filters: `q` (name, restaurant, city or phone), `status` (a state, or `open` = new + contacted; omitted = all), `limit` (1-200, default 50), `offset`. Rows are newest first and carry `createdAt, updatedAt, name, restaurant, city, phone, status, notes, contactedAt, repeatCount, convertedRestaurantId, source, locale`; `stats` = `{ open, new, contacted, converted, spam, archived, total }`.
- `operator_leads_purge(p_months integer default 12) -> integer` (service role): deletes leads older than that (the DPDP retention promise); run weekly by `GET /api/leads/purge` (Vercel cron, `CRON_SECRET`).

## Server (`src/app/api/leads/`)
- `GET /api/leads` -> `{ token }`: `<issuedAtMs>.<hmac>` (`src/lib/leads-token.ts`), `no-store`. The form asks for it when the page loads; it is valid from 3 s to 2 h after it was issued.
- `POST /api/leads` `{ name, restaurant, city, mobile, consent: true, token, enquiry_ref }` -> `201 { ok: true }`. Order: same-origin check, body <= 4 KB, honeypot `enquiry_ref` (filled = answered `201` and dropped), token (`too-fast` / `expired` / `invalid`), `validateLead` (`src/lib/leads.ts`, shared with the browser), IP hash, `operator_lead_submit`. Errors are `{ error: <code> }` with the HTTP status: `forbidden` 403, `invalid` 400 (413 for a body over 4 KB), the token codes `too-fast` `expired` `invalid` 400, field codes 400, `too-many` 429, `busy` 503, `not-configured` 503, `unknown` 500. Nothing personal is logged.

## Site UI (`src/site/cta/`, own design language, jelly allowed on the main CTA buttons only)
`CtaProvider` (one dialog per page, asks for the token when idle, `openCallback()`), `CtaButtons` (the pair, `WhatsappButton`, `CallbackButton`), `CallbackDialog` (native `<dialog>`: focus trap, Escape, inert page; a sheet from the bottom on a phone; targets >= 44 px; visible focus; labels tied to inputs; errors per field with `aria-describedby` and one `role="alert"`; the honeypot `enquiry_ref` is off-screen, `tabindex=-1`, `autocomplete=off`, `aria-hidden`; it is named so on purpose: a password manager or autofill that filled a field called `website` or `subject` would make the route drop a real lead without a trace, and only the fact of a drop is logged), `copy.ts` (every string), `leadsClient.ts` (token + send; it waits out the 3 s minimum invisibly, measured on the phone's OWN clock from the moment the token arrived, so a wrong phone clock cannot block a real person). Haptics: success `success`, error `error`. Reduced motion / `data-motion="static"`: no slide, no wobble. The hidden lab `/lab/cta` (noindex, DELETE BEFORE LAUNCH, like `/lab/jelly`) shows both states.

## Portal UI (`/platform/leads`, Material 3, additive)
`PlatformLeadsPage` modelled on `PlatformTranslationsPage`: stat cards (new, contacted, converted, and all leads with the open count), filter by state (default "open") and search, one card per lead (name, "restaurant, city", the ten digits with `tel:` and `wa.me` buttons opening a Hinglish greeting from `leadGreeting`, time since, repeat count, notes), a state control that saves at once and an edit-notes dialog. Nav entry "Leads" placed before Settings so the phone's bottom bar keeps its first four. Strings in en, hi, gu under `platform.leads.*` and `platform.nav.leads`.

## Microcopy
| Where | Text | Status |
|---|---|---|
| Buttons | WhatsApp par poochiye / Call-back chahiye | approved |
| Fields | Naam, Restaurant ka naam, Shehar, Mobile number | approved |
| Consent (unticked) | Mujhe phone ya WhatsApp par jawaab chahiye. | approved |
| Success | Mil gaya. Hum aapko phone karenge. | approved |
| Bad mobile | Number sahi nahi laga. 10 digit ka mobile number daaliye. | approved |
| WhatsApp prefill | Namaste, mujhe Restonu ke baare mein poochna hai. Mera restaurant: ___, shehar: ___. | approved |
| Missing name / restaurant / city | Apna naam likhiye. / Restaurant ka naam likhiye. / Shehar ka naam likhiye. | **NEW** |
| Consent missing | Aage badhne ke liye is box ko tick kijiye. | **NEW** |
| Sending / send failed | Bhej rahe hain... / Abhi bhej nahi paaye. Thodi der baad dobara koshish kijiye. | **NEW** |
| Too many tries | Bahut baar koshish ho chuki hai. Thodi der baad dobara koshish kijiye. | **NEW** |
| Fallback | Ya seedha WhatsApp par likhiye. | **NEW** |
| Notice under the form | Aapka naam aur number sirf aapko jawaab dene ke liye 12 mahine tak rakha jaata hai. | **NEW, a legal statement: check with the privacy text (B-faq/legal) before launch; no link to a privacy section exists yet** |
| Submit / close | Bhejiye / Band kijiye | **NEW** |
| Greeting staff open a lead's WhatsApp chat with (`leadGreeting` in `src/lib/leads.ts`) | Namaste <naam>, Restonu se baat kar rahe hain. Aapne call-back maanga tha. | **NEW** |

## Deferred on purpose
"Convert to customer" that prefills `NewCustomerPage` (it would change an existing product page, D-19; the table already has `converted_restaurant_id`), a nav badge with the number of new leads, a push or email to the owner when a lead arrives (needs an account or key), a CAPTCHA (needs keys; honeypot + token + throttle for now), the privacy section and its anchor (B-faq/legal).

## Tests (D-23: few and sharp; the full suite is never run)
| File | What it proves | Needs |
|---|---|---|
| `tests/unit/leads.test.mjs` | the form rules (every limit and error code), the token (too fast / ok / expired / forged), the address hash, the contact-number parsing and that the numbers come from the build settings | nothing |
| `tests/db/leads.test.mjs` | the live database: storing, re-validation, throttle, repeat merge, a closed table, staff access, notes-only saves, retention | the e2e fixtures (`node scripts/tenants.mjs e2e-setup free platform`) |
| `tests/e2e/leads-api.spec.ts` | the real route: token too fast / forged / missing, other site refused, bot answered like a success and stored nowhere, each field's error, the real insert, no address stored, a repeat is counted | a fresh `npm run build`, the fixtures; laptop only (no viewport) |
| `tests/e2e/lead-form.spec.ts` | the dialog on mobile, tablet and laptop with the route mocked: no WhatsApp link without a number, the link with `?wa=`, field errors, success, the 429 text, Escape and focus, no sideways overflow | a fresh build |
| `tests/e2e/platform-leads.spec.ts` | the inbox on mobile, tablet and laptop: a lead made through the database function appears, number and links, no overflow, 44 px targets, moves to Contacted, an owner is turned away | a fresh build, the fixtures |

Apply the migration with `node scripts/apply-migration.mjs supabase/migrations/20261207120000_platform_leads.sql` (idempotent).

## Known limits (accepted for now; a CAPTCHA such as Turnstile needs keys from the owner)
- The throttle counts per visitor address: someone rotating addresses gets past the 3-per-hour limit, and the 60-per-hour global breaker then answers `busy` to real visitors too (the dialog says it could not send and offers WhatsApp when a number exists). Staff cannot clear it by hand; it clears itself within the hour.
- The 24-hour repeat merge runs before the throttle: a script that keeps posting one known number only raises that lead's counter (capped at 20), it creates nothing.
- The form has no JavaScript fallback for the call-back button (the dialog needs script); the WhatsApp link works without it.
- There is no scroll lock behind the dialog (a future scroll-driven page may fight a lock).
