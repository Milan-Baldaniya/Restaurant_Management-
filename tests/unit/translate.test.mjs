// The translation worker's pure parts and its main loop, with fake engines and a fake database (no network, no keys).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { azureCode, baseCode, scriptOf, INDICTRANS2 } from '../../src/lib/translate/languages.ts';
import { checkTranslation, normalizeDigits } from '../../src/lib/translate/validate.ts';
import { createAzureEngine } from '../../src/lib/translate/engines/azure.ts';
import { createCloudflareEngine, readTranslation } from '../../src/lib/translate/engines/cloudflare.ts';
import { configuredEngines } from '../../src/lib/translate/engines/index.ts';
import { EngineError } from '../../src/lib/translate/engines/types.ts';
import { runTranslationBatch } from '../../src/lib/translate/run.ts';
import { aggregateStates, rowState } from '../../src/lib/translate/states.ts';

const reply = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });

describe('language codes', () => {
  test('regions are ignored and Azure spellings are mapped', () => {
    assert.equal(baseCode('GU-IN'), 'gu');
    assert.equal(azureCode('zh'), 'zh-Hans');
    assert.equal(azureCode('zh-TW'), 'zh-Hant');
    assert.equal(azureCode('gu'), 'gu');
    assert.equal(azureCode('pt-BR'), 'pt');
  });
  test('Cloudflare\'s IndicTrans2 names Gujarati guj_Gujr', () => {
    assert.equal(INDICTRANS2.gu, 'guj_Gujr');
    assert.equal(INDICTRANS2.hi, 'hin_Deva');
  });
  test('scripts are known for Indian languages and absent for Latin ones', () => {
    assert.ok(scriptOf('gu').test('ગુજરાતી'));
    assert.ok(!scriptOf('gu').test('Gujarati'));
    assert.ok(scriptOf('mr').test('मराठी'));
    assert.equal(scriptOf('fr'), null);
  });
});

describe('checkTranslation', () => {
  const ok = (source, output, target = 'gu', maxLength = 80) => checkTranslation({ source, output, target, maxLength });
  test('accepts a good translation and collapses stray whitespace', () => {
    assert.deepEqual(ok('Paneer Tikka', '  પનીર   ટિક્કા '), { ok: true, text: 'પનીર ટિક્કા' });
  });
  test('rejects empty and non-string output', () => {
    assert.equal(ok('Tea', '   ').reason, 'empty');
    assert.equal(ok('Tea', undefined).reason, 'empty');
  });
  test('rejects the wrong script, but allows a name left as typed', () => {
    assert.equal(ok('Cold coffee', 'Thanda kaafi').reason, 'wrong-script');
    assert.equal(ok('Paneer Tikka', 'Paneer Tikka').ok, true);
  });
  test('keeps every number: a price or a count may not change or vanish', () => {
    assert.equal(ok('5 pieces for 100', '૫ ટુકડા ૧૦૦ માટે').ok, true, 'Gujarati digits count as the same numbers');
    assert.equal(ok('5 pieces for 100', '5 ટુકડા 200 માટે').reason, 'numbers-changed');
    assert.equal(ok('5 pieces for 100', 'ટુકડા માટે').reason, 'numbers-changed');
    assert.equal(ok('Tea', 'ચા 1').reason, 'numbers-changed');
  });
  test('rejects what the database column would refuse', () => {
    assert.equal(ok('Tea', 'ચ'.repeat(81), 'gu', 80).reason, 'too-long');
  });
  test('digits of every Indian script are normalised', () => {
    assert.equal(normalizeDigits('१२३ ૪૫૬ ১২ ٧٨'), '123 456 12 78');
  });
});

describe('Azure engine', () => {
  const engine = (handler, extra = {}) => createAzureEngine({ key: 'k', region: 'centralindia', fetch: handler, ...extra });

  test('sends the key, region, language pair and texts, and returns the results in order', async () => {
    let seen;
    const e = engine(async (url, init) => {
      seen = { url, init };
      return reply(200, JSON.parse(init.body).map((x) => ({ translations: [{ text: `[gu] ${x.Text}`, to: 'gu' }] })));
    });
    assert.deepEqual(await e.translate(['Tea', 'Coffee'], 'en', 'gu'), ['[gu] Tea', '[gu] Coffee']);
    assert.match(seen.url, /\/translate\?api-version=3\.0&from=en&to=gu/);
    assert.equal(seen.init.headers['Ocp-Apim-Subscription-Key'], 'k');
    assert.equal(seen.init.headers['Ocp-Apim-Subscription-Region'], 'centralindia');
  });
  test('splits more than 100 texts into batches', async () => {
    let calls = 0;
    const e = engine(async (url, init) => { calls++; return reply(200, JSON.parse(init.body).map((x) => ({ translations: [{ text: x.Text }] }))); });
    const texts = Array.from({ length: 230 }, (_, i) => `t${i}`);
    assert.equal((await e.translate(texts, 'en', 'hi')).length, 230);
    assert.equal(calls, 3);
  });
  test('classifies failures', async () => {
    const kind = async (status, code) => {
      const e = engine(async () => reply(status, { error: { code, message: 'x' } }));
      try { await e.translate(['a'], 'en', 'gu'); } catch (error) { return error.kind; }
    };
    assert.equal(await kind(400, 400036), 'unsupported');
    assert.equal(await kind(403, 403001), 'quota');
    assert.equal(await kind(429, 429001), 'quota');
    assert.equal(await kind(401, 401000), 'auth');
    assert.equal(await kind(500, 500000), 'transient');
  });
  test('a network error is transient, and an answer of the wrong size is refused', async () => {
    await assert.rejects(engine(async () => { throw new Error('boom'); }).translate(['a'], 'en', 'gu'), (e) => e.kind === 'transient');
    await assert.rejects(engine(async () => reply(200, [])).translate(['a'], 'en', 'gu'), (e) => e.kind === 'transient');
  });
});

describe('Cloudflare engine', () => {
  test('reads the answer in every likely shape', () => {
    assert.equal(readTranslation({ result: { translations: ['નમસ્તે'] } }), 'નમસ્તે');
    assert.equal(readTranslation({ result: { translations: [{ text: 'નમસ્તે' }] } }), 'નમસ્તે');
    assert.equal(readTranslation({ result: { translated_text: 'hola' } }), 'hola');
    assert.equal(readTranslation({ result: { translation: 'hola' } }), 'hola');
    assert.equal(readTranslation({ result: {} }), null);
    assert.equal(readTranslation(null), null);
  });
  const make = (handler, extra = {}) => createCloudflareEngine({ accountId: 'acc', token: 't', fetch: handler, ...extra });

  test('English to Gujarati uses IndicTrans2; two other languages use M2M100; Latin-to-Indian from a non-English source is not IndicTrans2', async () => {
    const calls = [];
    const e = make(async (url, init) => { calls.push({ url, body: JSON.parse(init.body) }); return reply(200, { success: true, result: { translations: ['x'] } }); });
    assert.equal(e.supports('en', 'gu'), true);
    assert.equal(e.supports('hi', 'gu'), true, 'M2M100 covers hi to gu');
    assert.equal(e.supports('gu', 'gu'), false);
    assert.equal(e.supports('en', 'tlh'), false);
    await e.translate(['Tea'], 'en', 'gu');
    await e.translate(['चाय'], 'hi', 'gu');
    assert.match(calls[0].url, /\/accounts\/acc\/ai\/run\/@cf\/ai4bharat\/indictrans2-en-indic-1B$/);
    assert.deepEqual(calls[0].body, { text: 'Tea', target_language: 'guj_Gujr' });
    assert.match(calls[1].url, /@cf\/meta\/m2m100-1\.2b$/);
    assert.deepEqual(calls[1].body, { text: 'चाय', source_lang: 'hi', target_lang: 'gu' });
  });
  test('translates many texts with limited concurrency and keeps their order', async () => {
    let inFlight = 0, peak = 0;
    const e = make(async (url, init) => {
      inFlight++; peak = Math.max(peak, inFlight);
      await new Promise((r) => setTimeout(r, 5));
      inFlight--;
      return reply(200, { result: { translations: [`<${JSON.parse(init.body).text}>`] } });
    }, { concurrency: 3 });
    const texts = Array.from({ length: 10 }, (_, i) => `t${i}`);
    assert.deepEqual(await e.translate(texts, 'en', 'hi'), texts.map((t) => `<${t}>`));
    assert.ok(peak <= 3 && peak >= 2, `peak concurrency ${peak}`);
  });
  test('classifies failures, including the daily free allowance', async () => {
    const kind = async (status, errors) => {
      const e = make(async () => reply(status, { success: false, errors }));
      try { await e.translate(['a'], 'en', 'gu'); } catch (error) { return error.kind; }
    };
    assert.equal(await kind(429, [{ code: 4006, message: 'you have used up your daily free allocation of 10,000 neurons' }]), 'quota');
    assert.equal(await kind(429, [{ code: 3040, message: 'Capacity temporarily exceeded' }]), 'transient');
    assert.equal(await kind(401, [{ code: 10000, message: 'Authentication error' }]), 'auth');
    assert.equal(await kind(400, [{ code: 5006, message: 'bad input' }]), 'unsupported');
    await assert.rejects(make(async () => reply(200, { success: true, result: {} })).translate(['a'], 'en', 'gu'), (e) => e.kind === 'transient');
  });
});

describe('configuredEngines', () => {
  test('uses only engines whose keys are set, in the order asked for', () => {
    assert.deepEqual(configuredEngines({}).map((e) => e.name), []);
    assert.deepEqual(configuredEngines({ AZURE_TRANSLATOR_KEY: 'k' }).map((e) => e.name), ['azure']);
    assert.deepEqual(configuredEngines({ CLOUDFLARE_ACCOUNT_ID: 'a', CLOUDFLARE_API_TOKEN: 't' }).map((e) => e.name), ['cloudflare']);
    const both = { AZURE_TRANSLATOR_KEY: 'k', CLOUDFLARE_ACCOUNT_ID: 'a', CLOUDFLARE_API_TOKEN: 't' };
    assert.deepEqual(configuredEngines(both).map((e) => e.name), ['azure', 'cloudflare']);
    assert.deepEqual(configuredEngines({ ...both, TRANSLATE_ENGINES: 'cloudflare,azure' }).map((e) => e.name), ['cloudflare', 'azure']);
    assert.deepEqual(configuredEngines({ ...both, TRANSLATE_ENGINES: 'cloudflare' }).map((e) => e.name), ['cloudflare']);
  });
  test('TRANSLATE_ENABLED=false switches everything off', () => {
    assert.deepEqual(configuredEngines({ AZURE_TRANSLATOR_KEY: 'k', TRANSLATE_ENABLED: 'false' }), []);
  });
  test('half a Cloudflare setup (no token) is not an engine', () => {
    assert.deepEqual(configuredEngines({ CLOUDFLARE_ACCOUNT_ID: 'a' }), []);
  });
});

/** A fake database that behaves like the operator_translation_* functions for the worker's purposes. */
function fakeDb(jobs, { applyResult = 'applied' } = {}) {
  const log = { applied: [], failed: [], claims: 0 };
  let queue = [...jobs];
  return {
    log,
    async rpc(fn, args) {
      if (fn === 'operator_translation_claim') {
        log.claims++;
        const taken = queue.splice(0, args.p_limit);
        return { data: taken, error: null };
      }
      if (fn === 'operator_translation_apply') { log.applied.push(args); return { data: applyResult, error: null }; }
      if (fn === 'operator_translation_fail') { log.failed.push(args); return { data: null, error: null }; }
      throw new Error(`unexpected rpc ${fn}`);
    },
  };
}
const job = (over = {}) => ({ entity: 'menu_item', id: 'i1', field: 'name', locale: 'gu', sourceLocale: 'en', text: 'Paneer Tikka', hash: 'h', restaurantId: 'r', maxLength: 80, ...over });
const fakeEngine = (name, { supports = () => true, translate }) => ({ name, supports, translate });

describe('runTranslationBatch', () => {
  test('does nothing, and claims nothing, when no engine is switched on', async () => {
    const db = fakeDb([job()]);
    const summary = await runTranslationBatch(db, { engines: [] });
    assert.equal(summary.enabled, false);
    assert.equal(db.log.claims, 0);
  });

  test('translates a batch, checks it, and stores it; the same text is sent once', async () => {
    const db = fakeDb([job({ id: 'a' }), job({ id: 'b' }), job({ id: 'c', text: 'Masala Dosa' })]);
    const sent = [];
    const engine = fakeEngine('fake', { translate: async (texts) => { sent.push(texts); return texts.map((t) => `ગુ ${t}`); } });
    const summary = await runTranslationBatch(db, { engines: [engine] });
    assert.deepEqual(sent, [['Paneer Tikka', 'Masala Dosa']]);
    assert.equal(summary.applied, 3);
    assert.deepEqual(db.log.applied.map((a) => [a.p_id, a.p_text]), [['a', 'ગુ Paneer Tikka'], ['b', 'ગુ Paneer Tikka'], ['c', 'ગુ Masala Dosa']]);
    assert.equal(db.log.applied[0].p_hash, 'h');
  });

  test('a bad answer is never stored: it is reported as failed with the reason', async () => {
    const db = fakeDb([job({ text: 'Tea 5' })]);
    const engine = fakeEngine('fake', { translate: async () => ['ચા'] }); // lost the number
    const summary = await runTranslationBatch(db, { engines: [engine] });
    assert.equal(summary.applied, 0);
    assert.equal(summary.failed, 1);
    assert.equal(db.log.failed[0].p_error, 'numbers-changed');
    assert.equal(db.log.failed[0].p_outcome, 'failed');
  });

  test('falls through to the next engine when the first fails or cannot do the pair', async () => {
    const db = fakeDb([job()]);
    const down = fakeEngine('down', { translate: async () => { throw new EngineError('quota', 'out of free allowance'); } });
    const nope = fakeEngine('nope', { supports: () => false, translate: async () => { throw new Error('never called'); } });
    const good = fakeEngine('good', { translate: async (t) => t.map(() => 'પનીર ટિક્કા') });
    const summary = await runTranslationBatch(db, { engines: [down, nope, good] });
    assert.equal(summary.applied, 1);
  });

  test('all engines out of quota: try later without counting a failure; none handle the language: skipped; a temporary error: retry', async () => {
    const outcome = async (engines) => {
      const db = fakeDb([job()]);
      await runTranslationBatch(db, { engines });
      return db.log.failed[0]?.p_outcome;
    };
    const err = (kind) => fakeEngine(kind, { translate: async () => { throw new EngineError(kind, kind); } });
    assert.equal(await outcome([err('quota')]), 'later');
    assert.equal(await outcome([err('quota'), err('unsupported')]), 'later');
    assert.equal(await outcome([err('transient')]), 'retry');
    assert.equal(await outcome([err('quota'), err('transient')]), 'retry');
    assert.equal(await outcome([err('auth')]), 'retry');
    assert.equal(await outcome([fakeEngine('x', { supports: () => false, translate: async () => [] })]), 'skipped');
  });

  test('goes through English when no engine handles a non-English pair directly', async () => {
    const db = fakeDb([job({ sourceLocale: 'gu', locale: 'ta', text: 'ઢોકળા' })]);
    const calls = [];
    const engine = fakeEngine('pivot', {
      supports: (s, t) => s === 'en' || t === 'en',
      translate: async (texts, s, t) => { calls.push(`${s}>${t}`); return texts.map(() => (t === 'en' ? 'Dhokla' : 'டோக்லா')); },
    });
    const summary = await runTranslationBatch(db, { engines: [engine] });
    assert.deepEqual(calls, ['gu>en', 'en>ta']);
    assert.equal(summary.applied, 1);
    assert.equal(db.log.applied[0].p_text, 'டோக்லா');
  });

  test('a result the database calls stale is counted, not stored or retried', async () => {
    const db = fakeDb([job()], { applyResult: 'stale' });
    const engine = fakeEngine('fake', { translate: async (t) => t.map(() => 'પનીર') });
    const summary = await runTranslationBatch(db, { engines: [engine] });
    assert.equal(summary.stale, 1);
    assert.equal(db.log.failed.length, 0);
  });

  test('keeps claiming while the queue is full, and stops when it is empty', async () => {
    const many = Array.from({ length: 5 }, (_, i) => job({ id: `j${i}` }));
    const db = fakeDb(many);
    const engine = fakeEngine('fake', { translate: async (t) => t.map(() => 'પનીર') });
    const summary = await runTranslationBatch(db, { engines: [engine], batch: 2 });
    assert.equal(summary.applied, 5);
    assert.equal(db.log.claims, 3);
  });

  test('stops starting work after the time budget and gives the rest back for later', async () => {
    let t = 0;
    const db = fakeDb([job({ id: 'a', locale: 'gu' }), job({ id: 'b', locale: 'hi' })]);
    const engine = fakeEngine('fake', { translate: async (texts) => { t += 100; return texts.map(() => 'ગુ'); } });
    const summary = await runTranslationBatch(db, { engines: [engine], budgetMs: 50, now: () => t });
    assert.equal(summary.applied, 1);
    assert.equal(db.log.failed.length, 1);
    assert.equal(db.log.failed[0].p_outcome, 'later');
    assert.equal(db.log.failed[0].p_error, 'time-budget');
  });

  test('an error from the database while applying is retried, not lost', async () => {
    const db = fakeDb([job()]);
    const original = db.rpc;
    db.rpc = async (fn, args) => (fn === 'operator_translation_apply' ? { data: null, error: { message: 'deadlock' } } : original(fn, args));
    const engine = fakeEngine('fake', { translate: async (t) => t.map(() => 'પનીર') });
    const summary = await runTranslationBatch(db, { engines: [engine] });
    assert.equal(summary.retried, 1);
    assert.equal(db.log.failed[0].p_outcome, 'retry');
  });
});

describe('states shown to the owner', () => {
  test('each row maps to one state', () => {
    assert.equal(rowState({ origin: 'manual', status: 'done' }), 'manual');
    assert.equal(rowState({ origin: 'auto', status: 'done' }), 'auto');
    assert.equal(rowState({ origin: 'auto', status: 'pending' }), 'pending');
    assert.equal(rowState({ origin: 'auto', status: 'working' }), 'pending');
    assert.equal(rowState({ origin: 'auto', status: 'failed' }), 'failed');
    assert.equal(rowState({ origin: 'auto', status: 'skipped' }), 'skipped');
  });
  test('a language shows the worst of the fields, and items are kept apart', () => {
    const row = (id, field, locale, origin, status) => ({ entity: 'menu_item', entity_id: id, field, locale, origin, status });
    const map = aggregateStates([
      row('1', 'name', 'hi', 'manual', 'done'), row('1', 'description', 'hi', 'auto', 'done'),
      row('1', 'name', 'gu', 'auto', 'done'), row('1', 'description', 'gu', 'auto', 'failed'),
      row('2', 'name', 'hi', 'auto', 'pending'),
    ]);
    assert.deepEqual(map.get('menu_item:1'), { hi: 'auto', gu: 'failed' });
    assert.deepEqual(map.get('menu_item:2'), { hi: 'pending' });
    assert.equal(map.get('menu_item:3'), undefined);
  });
});
