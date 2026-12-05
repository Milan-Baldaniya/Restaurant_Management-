// Keeps docs/website honest so a reset session can trust it: RESUME-HERE is short and stamped with a real commit, every relative
// markdown link resolves, and no key-shaped value slipped in. Run: npm run docs:check
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const ROOT = 'docs/website';
const problems = [];

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (name.startsWith('_')) return [];
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.md') ? [p] : [];
  });

const resume = readFileSync(join(ROOT, 'RESUME-HERE.md'), 'utf8');
const lines = resume.split('\n').length;
if (lines > 80) problems.push(`RESUME-HERE.md has ${lines} lines (max 80; aim for 60)`);

const sha = resume.match(/last (?:site-)?code SHA: `([0-9a-f]{7,40})`/)?.[1];
if (!sha) problems.push('RESUME-HERE.md has no "last site-code SHA: `<sha>`" stamp');
else {
  try {
    execFileSync('git', ['cat-file', '-e', `${sha}^{commit}`], { stdio: 'ignore' });
  } catch {
    problems.push(`stamped SHA ${sha} is not a commit in this repo`);
  }
  // The stamp is the last commit that touched src/. Newer src commits mean the docs are behind the code (a warning, not a failure).
  try {
    const newer = execFileSync('git', ['log', '--oneline', `${sha}..HEAD`, '--', 'src'], { encoding: 'utf8' }).trim();
    if (newer) console.warn(`docs:check warning: src/ changed after the stamped SHA; update RESUME-HERE.md:\n${newer}`);
  } catch {
    /* an unknown SHA is already reported above */
  }
}

const KEY = /sbp_[A-Za-z0-9]{20,}|sb_secret_|eyJ[A-Za-z0-9_-]{30,}\.|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|sk-[A-Za-z0-9]{30,}|ghp_[A-Za-z0-9]{30,}|github_pat_|-----BEGIN [A-Z ]*PRIVATE KEY/;
for (const file of walk(ROOT)) {
  const text = readFileSync(file, 'utf8');
  if (KEY.test(text)) problems.push(`${file}: looks like it contains a key`);
  for (const m of text.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
    const target = m[1];
    if (/^[a-z]+:/i.test(target)) continue;
    if (!existsSync(resolve(dirname(file), target))) problems.push(`${file}: dead link -> ${target}`);
  }
}

if (problems.length) {
  console.error('docs:check FAILED\n - ' + problems.join('\n - '));
  process.exit(1);
}
console.log(`docs:check ok (${walk(ROOT).length} files, RESUME-HERE ${lines} lines, SHA ${sha})`);
