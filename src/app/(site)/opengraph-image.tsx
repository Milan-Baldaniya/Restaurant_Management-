/* eslint-disable @next/next/no-img-element -- ImageResponse draws plain <img> elements: next/image does not exist inside it. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { getActiveBrandLogo } from '@/lib/seasonal-brand';
import { COPY } from '@/site/copy/hinglish';

// The ISR share card of the public site: what WhatsApp, Telegram and Instagram show under a link to "/" (and to /privacy and /terms, which inherit it). 1200 x 630,
// a paper ground, the Restonu logo, the approved headline in the page's own words, set in Imbue 300 (the page's display face) and the table's tent card drawn as
// flat shapes: a folded card, a saffron front leaf with a blank paper panel (the real QR is the page's, never drawn here) over a sand back leaf, on the counter's
// edge. No gradient, no glow, no promise, no number, no face, no AI picture (so the AI caption of D4 7.6 has nothing to caption).
//
// ImageResponse cannot read next/font's woff2 or a variable font's axes, so Imbue comes as a STATIC instance (wght 300, opsz 100, Latin subset, 26 KB) made from the
// Google Fonts file with fontTools: src/site/sections/fonts/Imbue-300-opsz100-latin.ttf. Imbue is SIL OFL 1.1 with no Reserved Font Name; the copyright and licence
// stay in the file's name table. If the file cannot be read the card falls back to ImageResponse's default sans, and the build still passes.
//
// The card is prerendered at build time (it uses no dynamic API), so the logo and the font are read once. ImageResponse has no CSS custom properties: the values
// below are the tokens of src/site/tokens.css (paper, ink, sand, saffron) copied, the one place outside that file that holds colour literals. WhatsApp keeps the
// card in its cache: when this file changes, the page's link needs a new URL (the Sharing Debugger re-scrapes) before the new card shows.

export const alt = `Restonu: ${COPY.hero.headline}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 3600;

const PAPER = '#fffdf9';
const INK = '#1c2326';
const SAND = '#f6efe3';
const SAFFRON = '#f7761a';

/** A file of the repo as bytes, or null when it cannot be read (the card then does without it instead of failing the build). */
async function readOptional(...segments: string[]): Promise<Buffer | null> {
  try {
    return await readFile(join(process.cwd(), ...segments));
  } catch {
    return null;
  }
}

// Hinglish words that belong to the word before them ("Restaurant ke liye", "menu mein"): a line never starts with one.
const CLINGS_TO_THE_WORD_BEFORE = new Set(['ke', 'ka', 'ki', 'ko', 'se', 'par', 'mein', 'liye', 'tak']);

/**
 * The headline cut into three lines of about the same length, never ending a line (but the last) on a word of three letters or fewer ("ke", "aur") and never
 * starting one with a word that belongs to the word before it ("ke", "liye"), so a phrase is not torn apart. It works on the approved words, so the card always
 * says exactly what the page's h1 says.
 */
function threeLines(text: string): string[] {
  const words = text.split(' ');
  if (words.length < 3) return [text];
  let best: string[] = [text];
  let bestScore = Number.POSITIVE_INFINITY;
  for (let i = 1; i < words.length - 1; i++) {
    for (let j = i + 1; j < words.length; j++) {
      const lines = [words.slice(0, i).join(' '), words.slice(i, j).join(' '), words.slice(j).join(' ')];
      const widest = Math.max(...lines.map((line) => line.length));
      const squares = lines.reduce((sum, line) => sum + line.length * line.length, 0);
      const torn = lines.slice(0, -1).filter((line) => (line.split(' ').pop() ?? '').length <= 3).length;
      const orphaned = lines.slice(1).filter((line) => CLINGS_TO_THE_WORD_BEFORE.has((line.split(' ')[0] ?? '').toLowerCase())).length;
      const score = widest * 1000 + squares + (torn + orphaned) * 100000;
      if (score < bestScore) {
        bestScore = score;
        best = lines;
      }
    }
  }
  return best;
}

export default async function Image() {
  const [logoFile, imbue] = await Promise.all([readOptional('public', 'brand', getActiveBrandLogo().file), readOptional('src', 'site', 'sections', 'fonts', 'Imbue-300-opsz100-latin.ttf')]);
  const logo = logoFile ? `data:image/png;base64,${logoFile.toString('base64')}` : null;
  const lines = threeLines(COPY.hero.headline);

  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', padding: 64, background: PAPER, color: INK }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 700, height: '100%' }}>
          {logo ? (
            <img src={logo} alt="" width={270} height={95} />
          ) : (
            <div style={{ display: 'flex', fontSize: 72, fontWeight: 700, letterSpacing: -2 }}>restonu</div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', fontFamily: imbue ? 'Imbue' : undefined, fontWeight: imbue ? 300 : 400, fontSize: imbue ? 104 : 64, lineHeight: imbue ? 0.98 : 1.08 }}>
            {lines.map((line) => (
              <div key={line} style={{ display: 'flex' }}>
                {line}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', width: 96, height: 8, borderRadius: 4, background: SAFFRON }} />
        </div>

        <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', position: 'relative', width: 360, height: 440 }}>
            {/* the counter's edge */}
            <div style={{ display: 'flex', position: 'absolute', left: 0, bottom: 0, width: 360, height: 24, borderRadius: 12, background: INK }} />
            {/* the back leaf of the folded card: sand, peeking out above and to the right of the front leaf */}
            <div style={{ display: 'flex', position: 'absolute', left: 78, bottom: 24, width: 250, height: 372, borderRadius: 14, border: `6px solid ${INK}`, background: SAND }} />
            {/* the front leaf: saffron face, ink outline */}
            <div style={{ display: 'flex', position: 'absolute', left: 36, bottom: 24, width: 250, height: 340, borderRadius: 14, border: `6px solid ${INK}`, background: SAFFRON }} />
            {/* the blank panel where the table's QR goes: paper, no marks */}
            <div style={{ display: 'flex', position: 'absolute', left: 84, bottom: 96, width: 154, height: 154, borderRadius: 8, border: `6px solid ${INK}`, background: PAPER }} />
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: imbue ? [{ name: 'Imbue', data: imbue, weight: 300, style: 'normal' }] : undefined },
  );
}
