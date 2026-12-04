// Tries the switched-on translation engines on real menu text and prints the results, so a Gujarati or Hindi speaker can judge them
// BEFORE any restaurant relies on them. No database is touched and no key is printed.
//   npm run translate:check                      English to Hindi, Gujarati and Marathi
//   npm run translate:check -- ta bn             English to the languages you name (ISO codes)
//   npm run translate:check -- --engine cloudflare   only that engine (azure | cloudflare)
// Keys come from .env / .env.local: AZURE_TRANSLATOR_KEY (+ AZURE_TRANSLATOR_REGION) and/or CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN.
import fs from 'node:fs';
import { configuredEngines } from '../src/lib/translate/engines/index.ts';
import { checkTranslation } from '../src/lib/translate/validate.ts';

const ROOT = new URL('../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const env = { ...process.env };
for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(`${ROOT}${file}`)) continue;
  for (const line of fs.readFileSync(`${ROOT}${file}`, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const args = process.argv.slice(2);
const engineFlag = args.indexOf('--engine');
const only = engineFlag >= 0 ? args.splice(engineFlag, 2)[1] : null;
const targets = args.length ? args : ['hi', 'gu', 'mr'];

// What a menu actually holds: dish names (some are names that should stay as they are), a description, a category, an offer, and the
// words that matter most for safety.
const SAMPLES = [
  ['dish name', 'Paneer Tikka'],
  ['dish name', 'Butter Naan'],
  ['dish name', 'Masala Dosa'],
  ['dish name', 'Pav Bhaji'],
  ['dish name', 'Cold Coffee with Ice Cream'],
  ['description', 'Cottage cheese marinated in spices and grilled in the tandoor, served with mint chutney.'],
  ['description', 'Crispy rice crepe filled with spiced potato. Served with sambar and 2 chutneys.'],
  ['category', 'Starters'],
  ['category', 'Beverages'],
  ['offer', 'Weekend special: 10% off on orders above 500'],
  ['safety', 'Contains nuts'],
  ['safety', 'Pure vegetarian. Jain option available.'],
];

let engines = configuredEngines(env);
if (only) engines = engines.filter((e) => e.name === only);
if (engines.length === 0) {
  console.log('No translation engine is switched on. Set one of these in .env.local (or on Vercel):');
  console.log('  Cloudflare (free, no card): CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN');
  console.log('  Azure (free 2M characters a month, card needed): AZURE_TRANSLATOR_KEY and AZURE_TRANSLATOR_REGION');
  process.exit(1);
}

for (const engine of engines) {
  console.log(`\n=== ${engine.name} ===`);
  for (const target of targets) {
    if (!engine.supports('en', target)) {
      console.log(`\n[en to ${target}] not supported by ${engine.name}`);
      continue;
    }
    console.log(`\n[en to ${target}]`);
    try {
      const started = Date.now();
      const out = await engine.translate(SAMPLES.map(([, text]) => text), 'en', target);
      SAMPLES.forEach(([kind, text], i) => {
        const verdict = checkTranslation({ source: text, output: out[i], target, maxLength: 500 });
        console.log(`  ${kind.padEnd(11)} ${text}\n  ${' '.repeat(11)} -> ${out[i]}${verdict.ok ? '' : `   [REJECTED: ${verdict.reason}]`}`);
      });
      console.log(`  (${Date.now() - started} ms for ${SAMPLES.length} texts)`);
    } catch (error) {
      console.log(`  failed: ${error instanceof Error ? error.message : error}`);
    }
  }
}
console.log('\nAsk a native speaker to mark each line Good / Awkward / Wrong, and to mark any wrong allergen or diet word.');
