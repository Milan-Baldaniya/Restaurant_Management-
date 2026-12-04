// POST /api/platform/translations  { sourceLocale, targetLocale, sourceText, text, verified? }
// Writes or corrects one entry of the shared translation memory, as the signed-in company person (their own client, never the service key:
// the database function checks that they are company staff and writes the entry as the company's own). Before it is stored the wording is
// checked the way a machine translation is (right script, the same numbers, a length that fits): an entry is reused in every restaurant's
// menu, so a wrong one must not get in. Answers { refreshed } (how many automatic translations in menus were brought up to date) or
// { error } with a short code the screen turns into a sentence. Listing, confirming and deleting go straight to the database from the page.
import { NextResponse, type NextRequest } from 'next/server';
import { TRANSLATION_MAX } from '@/lib/platform/types';
import { checkTranslation } from '@/lib/translate/validate';
import { companyCaller, fail, failFromDatabase, sameOrigin } from '../_shared';

export const dynamic = 'force-dynamic';

/** The same shape of language code the database accepts ("hi", "gu", "zh-Hant"). */
const LOCALE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;

interface Body {
  sourceLocale?: unknown;
  targetLocale?: unknown;
  sourceText?: unknown;
  text?: unknown;
  verified?: unknown;
}

const tidy = (value: unknown) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);

  // Who is asking comes first: nobody who is not company staff learns anything about what the checks accept.
  const who = await companyCaller();
  if (who instanceof Response) return who;

  const body = (await request.json().catch(() => null)) as Body | null;
  if (!body || typeof body !== 'object') return fail('invalid', 400);

  const sourceLocale = typeof body.sourceLocale === 'string' ? body.sourceLocale.trim() : '';
  const targetLocale = typeof body.targetLocale === 'string' ? body.targetLocale.trim() : '';
  if (!LOCALE.test(sourceLocale) || !LOCALE.test(targetLocale) || sourceLocale === targetLocale) return fail('locale-invalid', 400);

  const sourceText = tidy(body.sourceText);
  if (!sourceText || Array.from(sourceText).length > TRANSLATION_MAX.source) return fail('source-invalid', 400);

  const verdict = checkTranslation({ source: sourceText, output: body.text, target: targetLocale, maxLength: TRANSLATION_MAX.text });
  if (!verdict.ok) return fail(verdict.reason, 400);

  const { data, error } = await who.me.rpc('platform_translation_memory_save', {
    p_source_locale: sourceLocale,
    p_target_locale: targetLocale,
    p_source_text: sourceText,
    p_text: verdict.text,
    p_verified: body.verified !== false,
  });
  if (error) return failFromDatabase(error.message);

  const refreshed = Number((data as { refreshed?: unknown } | null)?.refreshed);
  return NextResponse.json({ refreshed: Number.isFinite(refreshed) ? refreshed : 0 });
}
