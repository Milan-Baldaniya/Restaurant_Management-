import QRCode from 'qrcode';
import { getActiveBrandLogo } from '../../../lib/seasonal-brand.ts';

// The printable QR standee: the owner's Canva template (a header "restonu x <the restaurant>", the Gujarati headline "ભૂખ લાગી છે? / સ્કેન કરો અને મેનુ જુઓ!", an orange
// frame around the code, a yellow plate with the table's name, a checker band), redrawn as one SVG at the size of a 4 x 6 inch standee card (1200 x 1800 units = 300 dpi).
// Every table of every restaurant gets this same design; what changes is the QR code (the table's own link), the name on the yellow plate and, in the header, the
// restaurant itself: its logo when that is a wide mark that reads well beside "restonu x", otherwise its name, sized or broken into two lines to fit. No box is drawn.
//
// It is plain markup built by a pure function, so the same drawing serves the preview on the Tables page, the print sheet, the SVG file and the PNG file.
//   mode 'page'  for a page of the app: the logo and the two fonts come from the app's own files (print.css declares the fonts).
//   mode 'file'  for a file that opens anywhere: the logo and the fonts are written into it (`standeeAssets`), and it carries its real size (4in x 6in).
//
// The artwork is drawn in the template's own pixel space (1624 x 2290) and fitted into the 2:3 card by three groups (header, frame, footer), each moved
// down a little so the extra height of a 2:3 card (the template is A-series, 1:1.41) goes into the gaps. The colours are the design's own and fixed (like the
// logo); they do not follow the restaurant's colour or the admin's theme, because a printed standee is the same on every table.

export const STANDEE = {
  width: 1200,
  height: 1800,
  inches: { width: 4, height: 6 },
} as const;
export const MAX_LABEL_LENGTH = 24;

const C = {
  cream: '#FEF8EC',
  orange: '#F8761F',
  yellow: '#F5D306',
  ink: '#0B0B0B',
  qr: '#000000',
  white: '#FFFFFF',
  petal: '#FFFFFF',
  face: '#F5D306',
} as const;
const TEMPLATE_WIDTH = 1624;
const K = STANDEE.width / TEMPLATE_WIDTH;

const DISPLAY_FONT = "'Standee Oswald','Noto Sans Devanagari','Noto Sans Gujarati','Oswald',Impact,sans-serif";
/** The headline's face (rounded and heavy, like the template's) and the stack of a restaurant name: Latin letters use Oswald, Gujarati falls through to Baloo. */
const GUJARATI_FONT = "'Standee Baloo','Noto Sans Gujarati','Noto Sans Devanagari',sans-serif";
const NAME_FONT = "'Standee Oswald','Standee Baloo','Noto Sans Gujarati','Noto Sans Devanagari',Impact,sans-serif";
const TEXT_FONT = "'Standee Montserrat','Montserrat','Noto Sans Devanagari','Noto Sans Gujarati',Arial,sans-serif";

/** Advance widths of Oswald Bold, in em, for the characters a name is usually made of (the name is upper case; from the font file). Any other character is estimated at 0.62 em. */
const OSWALD_ADVANCE: Readonly<Record<string, number>> = {
  ' ': 0.256,
  '!': 0.257,
  '"': 0.36,
  '#': 0.534,
  $: 0.485,
  '%': 1.006,
  '&': 0.57,
  "'": 0.17,
  '(': 0.338,
  ')': 0.328,
  '*': 0.423,
  '+': 0.449,
  ',': 0.238,
  '-': 0.324,
  '.': 0.244,
  '/': 0.422,
  '0': 0.55,
  '1': 0.385,
  '2': 0.514,
  '3': 0.514,
  '4': 0.524,
  '5': 0.509,
  '6': 0.538,
  '7': 0.439,
  '8': 0.521,
  '9': 0.538,
  ':': 0.278,
  ';': 0.285,
  '?': 0.483,
  '@': 0.95,
  A: 0.551,
  B: 0.588,
  C: 0.563,
  D: 0.586,
  E: 0.447,
  F: 0.434,
  G: 0.582,
  H: 0.61,
  I: 0.301,
  J: 0.349,
  K: 0.567,
  L: 0.443,
  M: 0.704,
  N: 0.561,
  O: 0.586,
  P: 0.571,
  Q: 0.586,
  R: 0.6,
  S: 0.514,
  T: 0.445,
  U: 0.588,
  V: 0.526,
  W: 0.697,
  X: 0.515,
  Y: 0.493,
  Z: 0.433,
};
const OSWALD_CAP_HEIGHT = 0.81;

/** What is printed on the yellow plate: the owner's own name (upper case, as the template is), otherwise "TABLE NO.03" ("PARCEL" for the parcel counter). */
export function standeeLabel(table: { number: number; label?: string | null }): string {
  const own = (table.label ?? '').trim().replace(/\s+/g, ' ');
  if (own) return own.toUpperCase();
  return table.number === 0 ? 'PARCEL' : `TABLE NO.${String(table.number).padStart(2, '0')}`;
}

/** The size of the name on the plate: the template's size when it fits, smaller when it is long, and squeezed only past a point where the letters would be tiny. */
export function labelFit(text: string): {
  fontSize: number;
  textLength: number | null;
} {
  const FULL = 102;
  const MIN = 62;
  const MAX_WIDTH = 640;
  const em = [...text.toUpperCase()].reduce((sum, ch) => sum + (OSWALD_ADVANCE[ch] ?? OSWALD_ADVANCE[ch.toUpperCase()] ?? 0.62), 0);
  const natural = em * FULL;
  if (natural <= MAX_WIDTH) return { fontSize: FULL, textLength: null };
  const fitted = MAX_WIDTH / em;
  if (fitted >= MIN) return { fontSize: Math.floor(fitted), textLength: null };
  return { fontSize: MIN, textLength: MAX_WIDTH };
}

/** The restaurant's logo as a picture the card can draw: `href` is its address (a data URI in a file), with its real size so the card can tell whether it fits. */
export interface VenueLogo {
  href: string;
  width: number;
  height: number;
}
export interface StandeeVenue {
  name: string;
  logo?: VenueLogo | null;
}
/** The longest restaurant name the header uses (a longer one is cut). */
export const MAX_VENUE_NAME = 60;
/** The header's mark is at most this wide and this tall (template units, 1624 wide); no box is drawn around it. */
const MARK = { w: 469, h: 150 } as const;
/** A logo is used in the header when it is at least this much wider than tall (a name-and-symbol logo); a squarish mark would be small and would not say the name. */
export const LOGO_MIN_ASPECT = 1.7;

export function logoFitsHeader(logo?: VenueLogo | null): logo is VenueLogo {
  return !!logo && logo.width > 0 && logo.height > 0 && logo.width / logo.height >= LOGO_MIN_ASPECT;
}

const NAME_FULL = 86;
const NAME_TWO_LINES = 62;
const NAME_THREE_LINES = 46;
/** The smallest the name is drawn: below this a name is squeezed sideways instead of getting smaller. */
const NAME_MIN = 26;

const emOf = (text: string) => [...text].reduce((sum, ch) => sum + (OSWALD_ADVANCE[ch] ?? OSWALD_ADVANCE[ch.toUpperCase()] ?? 0.62), 0);

/** The words split into `n` lines so that the widest line is as narrow as it can be (every split of up to 3 lines is tried). */
function balancedLines(words: string[], n: number): string[] {
  const join = (from: number, to: number) => words.slice(from, to).join(' ');
  if (n === 1 || words.length < 2) return [words.join(' ')];
  let best: string[] = [words.join(' ')];
  let bestEm = Infinity;
  const consider = (lines: string[]) => {
    const em = Math.max(...lines.map(emOf));
    if (em < bestEm) {
      best = lines;
      bestEm = em;
    }
  };
  for (let i = 1; i < words.length; i += 1) {
    if (n === 2) consider([join(0, i), join(i, words.length)]);
    else for (let j = i + 1; j < words.length; j += 1) consider([join(0, i), join(i, j), join(j, words.length)]);
  }
  return best;
}

export interface VenueNameLine {
  text: string;
  /** Set only for a line that is still wider than the space at the smallest size: it is squeezed to this width. */
  textLength: number | null;
}

/**
 * The restaurant's name in the header, in the largest letters that fit: one line when the name is short, otherwise two or three lines (split at the spaces that make
 * the lines most even), whichever gives bigger letters (fewer lines win unless more lines make the letters at least 12 percent bigger). Only a name that cannot fit even
 * at the smallest size is squeezed sideways. Letters are upper case, like the plate; other scripts keep their own shape.
 */
export function venueNameFit(name: string, width: number = MARK.w): { lines: VenueNameLine[]; fontSize: number; width: number } {
  const text = name.trim().replace(/\s+/g, ' ').slice(0, MAX_VENUE_NAME).toUpperCase();
  if (!text) return { lines: [], fontSize: NAME_FULL, width: 0 };
  const words = text.split(' ');
  const largest = [0, NAME_FULL, NAME_TWO_LINES, NAME_THREE_LINES];
  let best: { lines: string[]; font: number } | null = null;
  for (let n = 1; n <= Math.min(3, words.length); n += 1) {
    const lines = balancedLines(words, n);
    const font = Math.min(largest[n], width / Math.max(...lines.map(emOf)));
    if (!best || font > best.font * 1.12) best = { lines, font };
  }
  const fontSize = Math.max(NAME_MIN, Math.floor(best!.font));
  const lines = best!.lines.map((line) => ({ text: line, textLength: emOf(line) * fontSize > width ? width : null }));
  return { lines, fontSize, width: Math.max(...best!.lines.map((line) => Math.min(width, emOf(line) * fontSize))) };
}

const escapeXml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (n: number) => String(Math.round(n * 100) / 100);

/** The QR code as one path: a square per dark module, in a box of `side` units, with a quiet zone of 4 modules all round (the standard asks for 4). */
export function qrPathFor(url: string, side: number): string {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const size = modules.size;
  const quiet = 4;
  const cell = side / (size + quiet * 2);
  const parts: string[] = [];
  for (let row = 0; row < size; row += 1) {
    let col = 0;
    while (col < size) {
      if (!modules.get(row, col)) {
        col += 1;
        continue;
      }
      let end = col;
      while (end < size && modules.get(row, end)) end += 1;
      parts.push(`M${num((quiet + col) * cell)} ${num((quiet + row) * cell)}h${num((end - col) * cell)}v${num(cell)}h${num(-(end - col) * cell)}z`);
      col = end;
    }
  }
  return parts.join('');
}

function star(cx: number, cy: number, arm: number): string {
  const c = arm * 0.22;
  return (
    `<path d="M${cx - arm} ${cy}Q${cx - c} ${cy - c} ${cx} ${cy - arm}Q${cx + c} ${cy - c} ${cx + arm} ${cy}Q${cx + c} ${cy + c} ${cx} ${cy + arm}Q${cx - c} ${cy + c} ${cx - arm} ${cy}Z" ` +
    `fill="${C.yellow}" stroke="${C.ink}" stroke-width="8" stroke-linejoin="round"/>`
  );
}

function frame(): string {
  const x0 = 278;
  const x1 = 1347;
  const y0 = 745;
  const y1 = 1798;
  const r = 125;
  const top = 1163;
  const mid = 1278;
  const bottom = 1393;
  const tipLeft = 172;
  const tipRight = 1453;
  const d =
    `M${x0 + r} ${y0}H${x1 - r}A${r} ${r} 0 0 1 ${x1} ${y0 + r}V${top}Q${x1} ${mid} ${tipRight} ${mid}Q${x1} ${mid} ${x1} ${bottom}V${y1 - r}A${r} ${r} 0 0 1 ${x1 - r} ${y1}` +
    `H${x0 + r}A${r} ${r} 0 0 1 ${x0} ${y1 - r}V${bottom}Q${x0} ${mid} ${tipLeft} ${mid}Q${x0} ${mid} ${x0} ${top}V${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`;
  return `<path d="${d}" fill="${C.orange}" stroke="${C.ink}" stroke-width="20" stroke-linejoin="round"/>${star(278, 1280, 72)}${star(1345, 1280, 72)}`;
}

function brackets(): string {
  const arm = `fill="none" stroke="${C.ink}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"`;
  return (
    `<g ${arm}>` +
    `<path d="M408 952V904a16 16 0 0 1 16-16H470"/><path d="M1216 952V904a16 16 0 0 0-16-16H1154"/>` +
    `<path d="M408 1604V1652a16 16 0 0 0 16 16H470"/><path d="M1216 1604V1652a16 16 0 0 1-16 16H1154"/>` +
    `</g>`
  );
}

function flower(): string {
  const cx = 1322;
  const cy = 783;
  const petals = [-82, -10, 62, 134, 206]
    .map((deg) => {
      const rad = (deg * Math.PI) / 180;
      return `<circle cx="${num(cx + Math.cos(rad) * 98)}" cy="${num(cy + Math.sin(rad) * 98)}" r="70" fill="${C.petal}" stroke="${C.ink}" stroke-width="3"/>`;
    })
    .join('');
  const eye = (x: number) => `<ellipse cx="${x}" cy="${cy - 4}" rx="13" ry="21" fill="${C.ink}"/><circle cx="${x - 3}" cy="${cy - 12}" r="4.5" fill="${C.white}"/>`;
  return (
    `<g>${petals}` +
    `<circle cx="${cx}" cy="${cy}" r="62" fill="${C.face}" stroke="${C.ink}" stroke-width="5"/>` +
    `${eye(cx - 19)}${eye(cx + 19)}` +
    `<ellipse cx="${cx}" cy="${cy + 10}" rx="6" ry="4.5" fill="${C.orange}"/>` +
    `<path d="M${cx - 15} ${cy + 22}q15 13 30 0" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/></g>`
  );
}

function smiley(): string {
  return (
    `<g><circle cx="42" cy="1572" r="138" fill="${C.ink}" opacity=".22" transform="translate(6 10)"/>` +
    `<circle cx="38" cy="1565" r="138" fill="${C.yellow}" stroke="${C.ink}" stroke-width="12"/>` +
    `<ellipse cx="2" cy="1522" rx="15" ry="26" fill="${C.ink}"/><ellipse cx="78" cy="1522" rx="15" ry="26" fill="${C.ink}"/>` +
    `<path d="M-14 1612Q56 1688 120 1590" fill="none" stroke="${C.ink}" stroke-width="11" stroke-linecap="round"/></g>`
  );
}

function squiggle(): string {
  const d = 'M1398 1884C1380 1800 1478 1792 1468 1862C1460 1918 1418 1904 1444 1852C1480 1782 1560 1796 1554 1862C1546 1918 1508 1904 1534 1852C1568 1782 1650 1798 1650 1864';
  return (
    `<g fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(1390 1860) scale(1.3) translate(-1390 -1860)"><path d="${d}" stroke="${C.ink}" stroke-width="40" transform="translate(6 8)" opacity=".25"/>` +
    `<path d="${d}" stroke="${C.ink}" stroke-width="40"/><path d="${d}" stroke="${C.yellow}" stroke-width="22"/></g>`
  );
}

function checker(): string {
  const cell = 112.7;
  const parts: string[] = [];
  for (let j = -1; j < 15; j += 1) {
    const x = 82 + cell * j;
    const even = ((j % 2) + 2) % 2 === 0;
    parts.push(`<rect x="${num(x)}" y="${even ? 2128 : 2240}" width="${num(cell)}" height="112" fill="${C.orange}" stroke="${C.ink}" stroke-width="2.5"/>`);
  }
  return parts.join('');
}

/** The "x" between the two names, drawn as two heavy strokes (the template's own letter is a heavy sans x). */
function times(x: number, cy: number): string {
  const w = 48;
  const h = 58;
  return `<path d="M${x} ${num(cy - h / 2)}L${x + w} ${num(cy + h / 2)}M${x + w} ${num(cy - h / 2)}L${x} ${num(cy + h / 2)}" fill="none" stroke="${C.ink}" stroke-width="17" stroke-linecap="butt"/>`;
}

/**
 * The header row, "restonu x <restaurant>", laid out as one line and centred on the card, so a short name and a long one both look right. With no restaurant (or one with
 * neither a fitting logo nor a name) only the Restonu logo is drawn, centred. Template units (1624 wide).
 */
function headerRow(venue: StandeeVenue | undefined, logoHref: string): string {
  const LOGO_W = 440;
  const LOGO_H = 155;
  const cy = 152;
  const useLogo = venue ? logoFitsHeader(venue.logo) : false;
  const name = venue && !useLogo ? venueNameFit(venue.name) : null;
  const hasMark = useLogo || (name !== null && name.lines.length > 0);
  if (!venue || !hasMark) {
    return `<image href="${logoHref}" xlink:href="${logoHref}" x="${812 - LOGO_W / 2}" y="${cy - LOGO_H / 2}" width="${LOGO_W}" height="${LOGO_H}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  const logo = useLogo ? venue.logo! : null;
  const markWidth = logo ? Math.min(MARK.w, MARK.h * (logo.width / logo.height)) : name!.width;
  const GAP_A = 105; // the Restonu logo to the x
  const GAP_B = 95; // the x to the restaurant
  const X_W = 48;
  const total = LOGO_W + GAP_A + X_W + GAP_B + markWidth;
  const left = Math.max(60, 812 - total / 2);
  const xAt = left + LOGO_W + GAP_A;
  const markAt = xAt + X_W + GAP_B;
  const markCx = markAt + markWidth / 2;

  let mark: string;
  if (logo) {
    const href = escapeXml(logo.href);
    mark = `<image href="${href}" xlink:href="${href}" x="${num(markAt)}" y="${num(cy - MARK.h / 2)}" width="${num(markWidth)}" height="${MARK.h}" preserveAspectRatio="xMidYMid meet"/>`;
  } else {
    const fit = name!;
    const lineHeight = fit.fontSize * 1.08;
    const first = cy - (lineHeight * (fit.lines.length - 1)) / 2 + (OSWALD_CAP_HEIGHT * fit.fontSize) / 2;
    mark = fit.lines
      .map((line, i) => {
        const tracking = line.textLength ? ` textLength="${num(line.textLength)}" lengthAdjust="spacingAndGlyphs"` : '';
        return `<text x="${num(markCx)}" y="${num(first + i * lineHeight)}" text-anchor="middle" font-family="${NAME_FONT}" font-weight="700" font-size="${fit.fontSize}"${tracking} fill="${C.ink}" data-part="venue">${escapeXml(line.text)}</text>`;
      })
      .join('');
  }
  return (
    `<image href="${logoHref}" xlink:href="${logoHref}" x="${num(left)}" y="${cy - LOGO_H / 2}" width="${LOGO_W}" height="${LOGO_H}" preserveAspectRatio="xMidYMid meet"/>` +
    times(xAt, cy + 4) +
    mark
  );
}

export interface StandeeInput {
  /** The link the QR code opens. */
  url: string;
  /** The name on the yellow plate (see `standeeLabel`). */
  label: string;
  /** The restaurant shown after "restonu x" in the header. Without it the header shows only the Restonu logo. */
  venue?: StandeeVenue;
  mode?: 'page' | 'file';
  /** The data the file mode writes into the picture (`standeeAssets`). */
  assets?: StandeeAssets;
}

export interface StandeeAssets {
  logo: string;
  oswald: string;
  montserrat: string;
  /** Baloo Bhai 2 (Gujarati), for the headline and for Gujarati restaurant names. */
  baloo: string;
}

/** The standee as SVG markup. */
export function standeeSvg({ url, label, venue, mode = 'page', assets }: StandeeInput): string {
  const text = label.trim() || ' ';
  const fit = labelFit(text);
  const labelBaseline = 1815 + OSWALD_CAP_HEIGHT * fit.fontSize * 0.5;
  const boxSide = 685;
  const qrOrigin = { x: 470, y: 935 };
  const logo = mode === 'file' && assets ? assets.logo : getActiveBrandLogo().light;
  const size = mode === 'file' ? ` width="${STANDEE.inches.width}in" height="${STANDEE.inches.height}in"` : '';
  const fonts =
    mode === 'file' && assets
      ? `<defs><style>@font-face{font-family:'Standee Oswald';font-weight:700;src:url(${assets.oswald}) format('woff2');}@font-face{font-family:'Standee Montserrat';font-weight:500;src:url(${assets.montserrat}) format('woff2');}@font-face{font-family:'Standee Baloo';font-weight:400 800;unicode-range:U+0951-0952,U+0964-0965,U+0A80-0AFF,U+200C-200D,U+20B9,U+25CC,U+A830-A839;src:url(${assets.baloo}) format('woff2');}</style></defs>`
      : '';
  const tracking = fit.textLength ? ` textLength="${fit.textLength}" lengthAdjust="spacingAndGlyphs"` : '';

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${STANDEE.width} ${STANDEE.height}"${size} data-standee="true" overflow="hidden">` +
    fonts +
    `<rect width="${STANDEE.width}" height="${STANDEE.height}" fill="${C.cream}"/>` +
    // Header: "restonu x <the restaurant>" and the two-line Gujarati headline.
    `<g transform="translate(0 24) scale(${K})">` +
    headerRow(venue, logo) +
    `<text x="812" y="452" text-anchor="middle" font-family="${GUJARATI_FONT}" font-weight="800" font-size="232" textLength="931" lengthAdjust="spacingAndGlyphs" fill="${C.ink}">ભૂખ લાગી છે?</text>` +
    `<text x="810" y="604" text-anchor="middle" font-family="${GUJARATI_FONT}" font-weight="500" font-size="90" textLength="626" lengthAdjust="spacingAndGlyphs" fill="${C.ink}">સ્કેન કરો અને મેનુ જુઓ!</text>` +
    `</g>` +
    // Frame: the orange frame with its two sparkles, the code, the corner brackets, the plate with the table's name, and the stickers.
    `<g transform="translate(0 56) scale(${K})">` +
    smiley() +
    frame() +
    brackets() +
    `<rect x="462.5" y="927.5" width="700" height="700" fill="${C.white}" stroke="${C.ink}" stroke-width="15"/>` +
    `<g transform="translate(${qrOrigin.x} ${qrOrigin.y})"><path d="${qrPathFor(url, boxSide)}" fill="${C.qr}" shape-rendering="crispEdges"/></g>` +
    `<rect x="439" y="1719" width="747" height="192" rx="22" fill="${C.yellow}" stroke="${C.ink}" stroke-width="18"/>` +
    `<text x="812.5" y="${num(labelBaseline)}" text-anchor="middle" font-family="${DISPLAY_FONT}" font-weight="700" font-size="${fit.fontSize}"${tracking} fill="${C.ink}" data-part="label">${escapeXml(text)}</text>` +
    flower() +
    squiggle() +
    `</g>` +
    // Footer: the web address and the checker band.
    `<g transform="translate(0 108) scale(${K})">` +
    `<text x="812" y="2038" text-anchor="middle" font-family="${TEXT_FONT}" font-weight="500" font-size="54" textLength="470" lengthAdjust="spacing" fill="${C.ink}" data-part="url">www.restonu.in</text>` +
    checker() +
    `</g>` +
    `</svg>`
  );
}
