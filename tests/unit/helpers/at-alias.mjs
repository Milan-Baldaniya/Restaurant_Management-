// Lets a unit test import app source that uses the `@/` alias or extension-less relative imports (what Next.js and tsc resolve but plain node does not).
// Call `await registerAtAlias()` once, BEFORE the first dynamic `import()` of such a file: static imports run before any code, so the test file
// imports its subject dynamically. Nothing here touches the app's own files.
import fs from 'node:fs';
import path from 'node:path';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../src');

const hookSource = `
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const SRC = ${JSON.stringify(SRC)};
const SUFFIXES = ['', '.ts', '/index.ts'];
const isFile = (file) => { try { return fs.statSync(file).isFile(); } catch { return false; } };
const firstFile = (base) => SUFFIXES.map((s) => base + s).find(isFile);

export async function resolve(specifier, context, next) {
  let base = null;
  if (specifier.startsWith('@/')) base = path.join(SRC, specifier.slice(2));
  else if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL?.startsWith('file:')) {
    const parent = fileURLToPath(context.parentURL);
    if (parent.startsWith(SRC)) base = path.resolve(path.dirname(parent), specifier);
  }
  const file = base && firstFile(base);
  if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
  return next(specifier, context);
}
`;

let done = false;
export function registerAtAlias() {
  if (done) return;
  done = true;
  register('data:text/javascript,' + encodeURIComponent(hookSource));
}
