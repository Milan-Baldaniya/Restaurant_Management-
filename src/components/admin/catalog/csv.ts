// CSV in and out of the menu, in the browser. A small parser instead of a library: the rules are few (quotes, embedded commas and
// line breaks, "" escapes, a BOM, CRLF) and a spreadsheet that Excel, Google Sheets or a text editor saved all have to read the same.
// This file imports only types, so it also runs under plain Node (the specs test the parser directly).
import type { MenuCategory, MenuImportRow } from '@/lib/services/types';

/** Excel needs this to read Hindi and Gujarati in a CSV as UTF-8 rather than as the local code page. */
export const CSV_BOM = '﻿';

/** What one `importRows` call accepts. */
export const IMPORT_CHUNK = 500;
/** A whole file stays below this, so one import is at most ten calls. */
export const MAX_IMPORT_ROWS = 5000;

// ── Parsing ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The separator Excel used for this file: a comma, or a semicolon or tab in some locales. Judged from the first line, outside quotes. */
export function detectDelimiter(text: string): string {
  const counts: Record<string, number> = { ',': 0, ';': 0, '\t': 0 };
  let quoted = false;
  for (const c of text) {
    if (c === '"') quoted = !quoted;
    else if (!quoted && (c === '\n' || c === '\r')) break;
    else if (!quoted && c in counts) counts[c] += 1;
  }
  return counts[';'] > counts[','] && counts[';'] >= counts['\t'] ? ';' : counts['\t'] > counts[','] ? '\t' : ',';
}

export interface ParsedCsv {
  /** One array of fields per record. A record may span several lines when a quoted field holds line breaks. */
  records: string[][];
  /** A quote was opened and never closed, so everything after it was read as one field. */
  unclosedQuote: boolean;
}

export function parseCsv(input: string, delimiter?: string): ParsedCsv {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const sep = delimiter ?? detectDelimiter(text);
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let quoted = false;
  let atStart = true;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else quoted = false;
    } else if (c === '"' && atStart) {
      // A quote opens a quoted field only at the very start of a field; in the middle of a word (5" pizza) it is just a character.
      quoted = true;
      atStart = false;
    } else if (c === sep) {
      record.push(field);
      field = '';
      atStart = true;
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i += 1;
      record.push(field);
      records.push(record);
      record = [];
      field = '';
      atStart = true;
    } else {
      field += c;
      atStart = false;
    }
  }
  // A last record with no line break after it; a file that ends with one adds no empty record.
  if (field !== '' || record.length > 0) {
    record.push(field);
    records.push(record);
  }
  return { records, unclosedQuote: quoted };
}

// ── Writing ───────────────────────────────────────────────────────────────────────────────────────────────────────────

// A text that starts with one of these is run as a formula by Excel and Sheets, so the export shows it as text with a leading quote;
// the import takes that quote off again, which keeps a download-edit-upload round trip lossless.
const FORMULA_START = /^[=+\-@]/;

const guardText = (value: string) => (FORMULA_START.test(value) ? `'${value}` : value);
const unguardText = (value: string) => (/^'[=+\-@]/.test(value) ? value.slice(1) : value);

function field(value: string | number | boolean): string {
  const text = String(value);
  return /[",\r\n]/.test(text) || text !== text.trim() ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Records to CSV text with CRLF line ends (what Excel writes). The BOM is added where the file is made, see `downloadCsv`. */
export function toCsv(records: (string | number | boolean)[][]): string {
  return records.map((r) => r.map(field).join(',')).join('\r\n') + '\r\n';
}

export const IMPORT_COLUMNS = ['category', 'name', 'description', 'price', 'dietary', 'available', 'popular'] as const;
export type ImportColumn = (typeof IMPORT_COLUMNS)[number];

/** The Hindi and Gujarati columns are written on export so a sheet can be translated, and are ignored when the file is imported. */
const EXPORT_COLUMNS = [...IMPORT_COLUMNS, 'name_hi', 'name_gu', 'description_hi', 'description_gu'];

const DIETARY_WORD = { veg: 'veg', non_veg: 'non-veg', egg: 'egg' } as const;

export function menuToCsv(categories: MenuCategory[]): string {
  const records: (string | number | boolean)[][] = [EXPORT_COLUMNS];
  for (const category of categories) {
    for (const item of category.items) {
      records.push([
        guardText(category.name.en ?? ''),
        guardText(item.name.en ?? ''),
        guardText(item.description.en ?? ''),
        item.price,
        item.dietary ? DIETARY_WORD[item.dietary] : '',
        item.isAvailable ? 'yes' : 'no',
        item.isPopular ? 'yes' : 'no',
        guardText(item.name.hi ?? ''),
        guardText(item.name.gu ?? ''),
        guardText(item.description.hi ?? ''),
        guardText(item.description.gu ?? ''),
      ]);
    }
  }
  return toCsv(records);
}

/** A header and three example rows: the shape an owner fills in. Example content, so English on purpose. */
export function templateCsv(): string {
  return toCsv([
    [...IMPORT_COLUMNS],
    ['Starters', 'Paneer tikka', 'Cottage cheese grilled in a clay oven, with mint chutney', 280, 'veg', 'yes', 'yes'],
    ['Starters', 'Chicken 65', 'Spicy fried chicken with curry leaves', 320, 'non-veg', 'yes', 'no'],
    ['Mains', 'Dal makhani', 'Black lentils simmered overnight, finished with butter', 260, 'veg', 'yes', 'no'],
  ]);
}

/** Saves text as a file. Called from a click, so the browser allows the download. */
export function downloadCsv(filename: string, csv: string) {
  const url = URL.createObjectURL(new Blob([CSV_BOM, csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // The download has started by the time the click returns; the address is only needed until then.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ── Reading an import ─────────────────────────────────────────────────────────────────────────────────────────────────

const HEADER_NAMES: Record<ImportColumn, string[]> = {
  category: ['category', 'categories', 'section', 'group'],
  name: ['name', 'dish', 'dish name', 'item', 'item name'],
  description: ['description', 'details'],
  price: ['price', 'rate', 'amount', 'mrp'],
  dietary: ['dietary', 'diet', 'type', 'veg or non-veg'],
  available: ['available', 'availability', 'in stock'],
  popular: ['popular', 'bestseller', 'best seller'],
};

const REQUIRED: ImportColumn[] = ['category', 'name', 'price'];

export type ImportReason = 'category-invalid' | 'name-invalid' | 'price-invalid' | 'row-invalid';

export interface ImportDraft {
  /** Rows to send, in file order. */
  rows: MenuImportRow[];
  /** The spreadsheet row (the header is row 1) of each entry in `rows`, for reporting errors in the owner's terms. */
  sheetRows: number[];
  /** Rows that look wrong before anything is sent. They are still sent, so the server's answer is the one that counts. */
  problems: { row: number; reason: ImportReason }[];
  missingColumns: ImportColumn[];
  unclosedQuote: boolean;
  /** Records below the header, blank ones included. */
  totalRecords: number;
}

const TRUE_WORDS = ['true', 't', 'yes', 'y', 'on', '1'];
const FALSE_WORDS = ['false', 'f', 'no', 'n', 'off', '0'];

/** Yes/no cells the way the database reads them. An empty cell is "not said"; anything else is passed on so the server can refuse the row. */
function flag(raw: string): boolean | string | undefined {
  const word = raw.trim().toLowerCase();
  if (!word) return undefined;
  if (TRUE_WORDS.includes(word)) return true;
  if (FALSE_WORDS.includes(word)) return false;
  return raw.trim();
}

/** The amount in a price cell as the database reads it ("₹1,200", "12.50"), or null. */
export function priceOfCell(raw: string | number): number | null {
  const text = String(raw).trim().replace(/[,\s₹$]/g, '');
  return /^[0-9]+(\.[0-9]{1,2})?$/.test(text) ? Number(text) : null;
}

const characters = (text: string) => Array.from(text).length;

/** Why a row would be refused by the server, judged by the same rules, or null. */
export function problemOf(row: MenuImportRow): ImportReason | null {
  const category = row.category.trim();
  const name = row.name.trim();
  const price = priceOfCell(row.price);
  if (!category || characters(category) > 60) return 'category-invalid';
  if (!name || characters(name) > 80) return 'name-invalid';
  if (price === null || price >= 1_000_000) return 'price-invalid';
  if (typeof row.available === 'string' || typeof row.popular === 'string') return 'row-invalid';
  return null;
}

const headerKey = (cell: string) => cell.trim().toLowerCase().replace(/\s+/g, ' ');

export function readImport(text: string): ImportDraft {
  const { records, unclosedQuote } = parseCsv(text);
  const draft: ImportDraft = { rows: [], sheetRows: [], problems: [], missingColumns: [], unclosedQuote, totalRecords: Math.max(records.length - 1, 0) };
  if (records.length === 0) {
    draft.missingColumns = [...REQUIRED];
    return draft;
  }

  const header = records[0].map(headerKey);
  const index = {} as Partial<Record<ImportColumn, number>>;
  for (const column of IMPORT_COLUMNS) {
    const at = header.findIndex((h) => HEADER_NAMES[column].includes(h));
    if (at >= 0) index[column] = at;
  }
  draft.missingColumns = REQUIRED.filter((c) => index[c] === undefined);
  if (draft.missingColumns.length > 0) return draft;

  const cell = (record: string[], column: ImportColumn) => {
    const at = index[column];
    return at === undefined ? '' : unguardText((record[at] ?? '').trim());
  };

  for (let i = 1; i < records.length; i++) {
    const record = records[i];
    if (record.every((c) => !c.trim())) continue;
    const row: MenuImportRow = { category: cell(record, 'category'), name: cell(record, 'name'), price: cell(record, 'price') };
    const description = cell(record, 'description');
    if (description) row.description = description;
    const dietary = cell(record, 'dietary');
    if (dietary) row.dietary = dietary;
    const available = flag(cell(record, 'available'));
    if (available !== undefined) row.available = available as boolean;
    const popular = flag(cell(record, 'popular'));
    if (popular !== undefined) row.popular = popular as boolean;

    draft.rows.push(row);
    draft.sheetRows.push(i + 1);
    const problem = problemOf(row);
    if (problem) draft.problems.push({ row: i + 1, reason: problem });
  }
  return draft;
}
