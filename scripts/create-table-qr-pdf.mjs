#!/usr/bin/env node
// Build printable PDFs from Restonu's existing 4x6 QR standee artwork.
// A4 2x2: node --experimental-strip-types --no-warnings scripts/create-table-qr-pdf.mjs
// One 4x6 standee per page: node --experimental-strip-types --no-warnings scripts/create-table-qr-pdf.mjs --single-6x4
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';
import { chromium } from '@playwright/test';
import { getActiveBrandLogo } from '../src/lib/seasonal-brand.ts';
import { standeeLabel, standeeSvg } from '../src/components/admin/venue/standee.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SINGLE_6X4 = process.argv.includes('--single-6x4');
const RAMDUT_ONLY = process.argv.includes('--ramdut-only');
const GITA_ONLY = process.argv.includes('--gita-only');
const GITA_RAMDUT_ONLY = process.argv.includes('--gita-ramdut-only');
const OUTPUT = path.join(ROOT, 'onboarding', RAMDUT_ONLY
  ? (SINGLE_6X4 ? 'ramdut-idli-menduvada-dosa-table-qr-6x4.pdf' : 'ramdut-idli-menduvada-dosa-table-qr-a4.pdf')
  : GITA_RAMDUT_ONLY
    ? (SINGLE_6X4 ? 'gita-ramdut-table-qr-6x4.pdf' : 'gita-ramdut-table-qr-a4.pdf')
  : GITA_ONLY
    ? (SINGLE_6X4 ? 'gitas-fast-food-table-qr-6x4.pdf' : 'gitas-fast-food-table-qr-a4.pdf')
  : (SINGLE_6X4 ? 'table-qr-6x4.pdf' : 'table-qr-a4.pdf'));
const PREVIEW = path.join(ROOT, 'tmp', RAMDUT_ONLY
  ? (SINGLE_6X4 ? 'ramdut-idli-menduvada-dosa-table-qr-6x4-preview.png' : 'ramdut-idli-menduvada-dosa-table-qr-a4-preview.png')
  : GITA_RAMDUT_ONLY
    ? (SINGLE_6X4 ? 'gita-ramdut-table-qr-6x4-preview.png' : 'gita-ramdut-table-qr-a4-preview.png')
  : GITA_ONLY
    ? (SINGLE_6X4 ? 'gitas-fast-food-table-qr-6x4-preview.png' : 'gitas-fast-food-table-qr-a4-preview.png')
  : (SINGLE_6X4 ? 'table-qr-6x4-preview.png' : 'table-qr-a4-preview.png'));
const BASE_URL = 'https://www.restonu.in';

const allRequested = [
  { slug: 'mr-ghughra-wala', count: 3 },
  { slug: 'patel-dosa', count: 7 },
  { slug: 'mr-jk-chole-kulcha', count: 4 },
  { slug: 'shri-radhe-locho-live-khaman', count: 3 },
  { slug: 'dev-cheese-aloopuri', count: 4 },
  { slug: 'ramdut-idli-menduvada-dosa', count: 2 },
];
const requested = RAMDUT_ONLY
  ? [{ slug: 'ramdut-idli-menduvada-dosa', count: 2 }]
  : GITA_RAMDUT_ONLY
    ? [
      { slug: 'gitas-fast-food-punagam', count: 4 },
      { slug: 'ramdut-idli-menduvada-dosa', count: 2 },
    ]
  : GITA_ONLY
    ? [{ slug: 'gitas-fast-food-punagam', count: 2 }]
    : allRequested;

function loadEnv() {
  const env = {};
  for (const file of ['.env', '.env.local']) {
    const filePath = path.join(ROOT, file);
    if (!fs.existsSync(filePath)) continue;
    for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^([A-Za-z_]\w*)=(.*)$/);
      if (match) env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }
  return env;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function localDataUri(relativePath, mime) {
  const bytes = fs.readFileSync(path.join(ROOT, relativePath));
  return `data:${mime};base64,${bytes.toString('base64')}`;
}

async function remoteImageData(url) {
  if (!url) return null;
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    const metadata = await sharp(bytes).metadata();
    if (!metadata.width || !metadata.height) return null;
    const mime = response.headers.get('content-type')?.split(';')[0] || 'image/webp';
    return { href: `data:${mime};base64,${bytes.toString('base64')}`, width: metadata.width, height: metadata.height };
  } catch {
    return null;
  }
}

function tableUrl(slug, number, token) {
  return `${BASE_URL}/r/${slug}?menu=v2&table=${number}&t=${token}`;
}

async function getCards() {
  const env = loadEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Missing Supabase service configuration.');
  const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: restaurants, error: restaurantError } = await db
    .from('restaurants')
    .select('id,name,slug,logo_url')
    .in('slug', requested.map((entry) => entry.slug));
  if (restaurantError) throw restaurantError;

  const bySlug = new Map((restaurants ?? []).map((restaurant) => [restaurant.slug, restaurant]));
  const assets = {
    logo: localDataUri(path.join('public', 'brand', getActiveBrandLogo().file), 'image/png'),
    oswald: localDataUri('public/fonts/standee/oswald-700.woff2', 'font/woff2'),
    montserrat: localDataUri('public/fonts/standee/montserrat-500.woff2', 'font/woff2'),
    baloo: localDataUri('public/fonts/standee/baloo-bhai-2-gujarati.woff2', 'font/woff2'),
  };
  const cards = [];
  for (const entry of requested) {
    const restaurant = bySlug.get(entry.slug);
    if (!restaurant) throw new Error(`Restaurant not found: ${entry.slug}`);
    const { data: tables, error: tableError } = await db
      .from('tables')
      .select('table_number,qr_token,is_active,label')
      .eq('restaurant_id', restaurant.id)
      .in('table_number', Array.from({ length: entry.count }, (_, index) => index + 1))
      .order('table_number');
    if (tableError) throw tableError;
    const tableByNumber = new Map((tables ?? []).map((table) => [table.table_number, table]));
    const venueLogo = await remoteImageData(restaurant.logo_url);
    for (let number = 1; number <= entry.count; number += 1) {
      const table = tableByNumber.get(number);
      if (!table || !table.is_active || !table.qr_token) throw new Error(`${entry.slug} is missing active QR table ${number}`);
      const url = tableUrl(entry.slug, number, table.qr_token);
      const label = standeeLabel({ number, label: table.label });
      const svg = standeeSvg({
        url,
        label,
        venue: { name: restaurant.name, logo: venueLogo },
        mode: 'file',
        assets,
      });
      cards.push({ svg, url, restaurant: restaurant.name, number });
    }
  }
  return cards;
}

function htmlFor(cards) {
  if (SINGLE_6X4) {
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      @page { size: 101.6mm 152.4mm; margin: 0; }
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; width: 101.6mm; background: #fff; }
      body { overflow: hidden; }
      .sheet {
        width: 101.6mm;
        height: 152.4mm;
        page-break-after: always;
      }
      .sheet:last-child { page-break-after: auto; }
      .standee { width: 101.6mm; height: 152.4mm; overflow: hidden; }
      .standee > svg { display: block; width: 101.6mm; height: 152.4mm; }
    </style>
  </head>
  <body>${cards.map((card) => `<section class="sheet"><div class="standee" aria-label="${escapeHtml(card.restaurant)} table ${card.number}">${card.svg}</div></section>`).join('')}</body>
</html>`;
  }

  const sheets = [];
  for (let index = 0; index < cards.length; index += 4) {
    const group = cards.slice(index, index + 4);
    sheets.push(`<section class="sheet">${group.map((card) => `<div class="standee" aria-label="${escapeHtml(card.restaurant)} table ${card.number}">${card.svg}</div>`).join('')}</section>`);
  }
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      @page { size: 210mm 297mm; margin: 0; }
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; width: 210mm; background: #fff; }
      body { overflow: hidden; }
      .sheet {
        width: 210mm;
        height: 297mm;
        padding: 10mm;
        display: grid;
        grid-template-columns: 90mm 90mm;
        grid-template-rows: 135mm 135mm;
        column-gap: 10mm;
        row-gap: 7mm;
        page-break-after: always;
      }
      .sheet:last-child { page-break-after: auto; }
      .standee { width: 90mm; height: 135mm; overflow: hidden; }
      .standee > svg { display: block; width: 90mm; height: 135mm; }
    </style>
  </head>
  <body>${sheets.join('')}</body>
</html>`;
}

const cards = await getCards();
const expectedCards = requested.reduce((total, entry) => total + entry.count, 0);
if (cards.length !== expectedCards) throw new Error(`Expected ${expectedCards} QR standees, got ${cards.length}`);

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({
    viewport: SINGLE_6X4 ? { width: 384, height: 576 } : { width: 794, height: 1123 },
    deviceScaleFactor: 1,
  });
  await page.setContent(htmlFor(cards), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts?.ready);
  const pdf = await page.pdf({
    width: SINGLE_6X4 ? '101.6mm' : '210mm',
    height: SINGLE_6X4 ? '152.4mm' : '297mm',
    printBackground: true,
    preferCSSPageSize: true,
    margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
  });
  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, pdf);
  fs.mkdirSync(path.dirname(PREVIEW), { recursive: true });
  await page.screenshot({ path: PREVIEW, fullPage: false });
  console.log(JSON.stringify({
    output: OUTPUT,
    cards: cards.length,
    pages: SINGLE_6X4 ? cards.length : Math.ceil(cards.length / 4),
    layout: SINGLE_6X4 ? 'one existing Restonu 4x6 standee per page' : '2x2 existing Restonu 4x6 standees on A4',
    pageSize: SINGLE_6X4 ? '4in x 6in (101.6mm x 152.4mm)' : 'A4',
    preview: PREVIEW,
  }, null, 2));
} finally {
  await browser.close();
}
