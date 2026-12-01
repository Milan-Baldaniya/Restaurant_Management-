// Verifies the inventory-card -> live-specimen mapping used by the /design-system shell.
//
//   node --experimental-strip-types scripts/check-card-specimens.mjs
//
// Loads src/design-system/docs/specimens/specimenMeta.ts (pure data, no imports) and the generated inventory, then
// asserts that every `live` card maps to 1..6 existing specimen ids and prints card id -> specimen ids.
// Exits 1 on any failure.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const metaFile = path.join(root, 'src/design-system/docs/specimens/specimenMeta.ts');
const invFile = path.join(root, 'src/design-system/docs/ds-inventory.generated.ts');

const { SPECIMEN_META, specimenIdsForCard, MAX_SPECIMENS_PER_CARD } = await import(pathToFileURL(metaFile).href);

async function loadCards() {
  try {
    const mod = await import(pathToFileURL(invFile).href);
    if (Array.isArray(mod.DS_CARDS)) return mod.DS_CARDS;
  } catch {
    /* strip-types could not load the inventory: fall through to the text reader */
  }
  const text = fs.readFileSync(invFile, 'utf8');
  const marker = 'export const DS_CARDS: DsCard[] = ';
  const start = text.indexOf(marker);
  if (start < 0) throw new Error('DS_CARDS not found in ' + invFile);
  const from = text.indexOf('[', start + marker.length);
  const to = text.lastIndexOf(']');
  return JSON.parse(text.slice(from, to + 1));
}

const cards = await loadCards();
const live = cards.filter((c) => c.kind === 'live');
const failures = [];

// specimen meta sanity
const ids = SPECIMEN_META.map((s) => s.id);
if (ids.length !== 24) failures.push(`expected 24 specimens, found ${ids.length}`);
if (new Set(ids).size !== ids.length) failures.push('duplicate specimen ids in SPECIMEN_META');
for (const s of SPECIMEN_META) {
  if (!/^\d\.\d$/.test(s.id)) failures.push(`bad specimen id "${s.id}"`);
  if (!Array.isArray(s.components) || s.components.some((c) => !/^M3\w+$/.test(c))) failures.push(`specimen ${s.id}: bad components`);
}
const known = new Set(ids);

const rows = [];
for (const card of live) {
  let mapped;
  try {
    mapped = specimenIdsForCard(card);
  } catch (e) {
    failures.push(`${card.id}: specimenIdsForCard threw ${e && e.message}`);
    continue;
  }
  if (!Array.isArray(mapped) || mapped.length < 1) failures.push(`${card.id}: no specimen mapped`);
  else {
    if (mapped.length > MAX_SPECIMENS_PER_CARD) failures.push(`${card.id}: ${mapped.length} specimens (> ${MAX_SPECIMENS_PER_CARD})`);
    if (new Set(mapped).size !== mapped.length) failures.push(`${card.id}: duplicate specimen ids ${mapped.join(',')}`);
    for (const id of mapped) if (!known.has(id)) failures.push(`${card.id}: unknown specimen id "${id}"`);
  }
  const viaM3 = SPECIMEN_META.some((s) => (mapped || []).includes(s.id) && s.components.some((c) => card.m3.includes(c)));
  rows.push({ id: card.id, group: card.group, name: card.name, via: viaM3 ? 'm3' : 'fallback', ids: (mapped || []).join(', ') });
}

const w = (k) => Math.max(k.length, ...rows.map((r) => String(r[k]).length));
const cols = [['id', w('id')], ['via', 8], ['ids', 0]];
console.log(`live cards: ${live.length} of ${cards.length} (static: ${cards.length - live.length}); specimens: ${ids.length}\n`);
console.log(`${'card id'.padEnd(cols[0][1])}  ${'via'.padEnd(cols[1][1])}  specimen ids`);
console.log(`${'-'.repeat(cols[0][1])}  ${'-'.repeat(cols[1][1])}  ${'-'.repeat(24)}`);
for (const r of rows) console.log(`${r.id.padEnd(cols[0][1])}  ${r.via.padEnd(cols[1][1])}  ${r.ids}`);

const covered = new Set(rows.flatMap((r) => r.ids.split(', ').filter(Boolean)));
const unused = ids.filter((i) => !covered.has(i));
console.log(`\nspecimens referenced by >=1 card: ${covered.size}/${ids.length}${unused.length ? ` (unused: ${unused.join(', ')})` : ''}`);
console.log(`mapped via m3 intersection: ${rows.filter((r) => r.via === 'm3').length}, via keyword fallback: ${rows.filter((r) => r.via === 'fallback').length}`);

if (live.length !== 54) failures.push(`expected 54 live cards, found ${live.length}`);

if (failures.length) {
  console.error(`\nFAILED (${failures.length}):`);
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}
console.log(`\nOK: all ${live.length} live cards map to 1-${MAX_SPECIMENS_PER_CARD} existing specimens.`);
