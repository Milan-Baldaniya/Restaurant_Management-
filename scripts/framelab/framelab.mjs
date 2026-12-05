// Frame Lab: read a video frame by frame instead of from one screenshot (website v2, docs/website/PLAN.md section 4).
//
//   node scripts/framelab/framelab.mjs prepare <id> <url-or-file>     download, probe, extract every frame, motion-energy curve, overview sheets
//   node scripts/framelab/framelab.mjs window  <id> <startMs> <endMs> [everyNthFrame=1] [cols=3] [rows=2]   dense sheets of one time window
//   node scripts/framelab/framelab.mjs zoom    <id> <frameNo> <x> <y> <w> <h> [scale=2]                      full-resolution crop of one frame
//
// Output: docs/website/references/_frames/<id>/ (git-ignored: third-party material never goes into git). Needs ffmpeg + ffprobe
// (PATH, or HYPERFRAMES_FFMPEG_PATH / the winget Links folder) and `sharp` (already a dependency of Next.js).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const ROOT = 'docs/website/references/_frames';

function findBin(name) {
  const candidates = [process.env[`HYPERFRAMES_${name.toUpperCase()}_PATH`], join(process.env.LOCALAPPDATA ?? '', 'Microsoft/WinGet/Links', `${name}.exe`)].filter(Boolean);
  for (const c of candidates) if (existsSync(c)) return c;
  return name;
}
const FFMPEG = findBin('ffmpeg');
const FFPROBE = findBin('ffprobe');
const run = (bin, args, opts = {}) => execFileSync(bin, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...opts });

async function download(url, dest) {
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36' } });
  if (!res.ok) throw new Error(`download failed: HTTP ${res.status} for ${url}`);
  writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
}

function probe(file) {
  const j = JSON.parse(run(FFPROBE, ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', file]));
  const v = j.streams.find((s) => s.codec_type === 'video');
  const [n, d] = v.r_frame_rate.split('/').map(Number);
  return {
    width: v.width, height: v.height, fps: n / d, codec: v.codec_name, durationSec: Number(j.format.duration), frames: Number(v.nb_frames) || null,
    hasAudio: j.streams.some((s) => s.codec_type === 'audio'), sizeBytes: Number(j.format.size),
  };
}

const escapeXml = (s) => s.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);

async function sheet(frames, { dir, outFile, cols, rows, tileW, label }) {
  const first = await sharp(join(dir, 'f', frames[0].file)).metadata();
  const tileH = Math.round((tileW * first.height) / first.width);
  const gap = 6;
  const W = cols * tileW + (cols + 1) * gap;
  const H = rows * (tileH + 22) + (rows + 1) * gap;
  const layers = [];
  for (const [i, fr] of frames.entries()) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const x = gap + c * (tileW + gap);
    const y = gap + r * (tileH + 22 + gap);
    const img = await sharp(join(dir, 'f', fr.file)).resize({ width: tileW }).jpeg({ quality: 86 }).toBuffer();
    layers.push({ input: img, left: x, top: y });
    const text = escapeXml(label(fr));
    layers.push({
      input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${tileW}" height="22"><rect width="100%" height="100%" fill="#000"/><text x="6" y="16" font-family="Arial, sans-serif" font-size="13" fill="#fff">${text}</text></svg>`),
      left: x, top: y + tileH,
    });
  }
  await sharp({ create: { width: W, height: H, channels: 3, background: '#161616' } }).composite(layers).jpeg({ quality: 88 }).toFile(outFile);
}

async function prepare(id, src) {
  const dir = join(ROOT, id);
  mkdirSync(join(dir, 'f'), { recursive: true });
  let file = join(dir, 'source.mp4');
  if (/^https?:/i.test(src)) await download(src, file);
  else file = src;
  const meta = probe(file);
  run(FFMPEG, ['-v', 'error', '-y', '-i', file, '-vf', 'scale=480:-2:flags=lanczos', '-q:v', '3', join(dir, 'f', '%04d.jpg')]);
  const files = readdirSync(join(dir, 'f')).filter((f) => f.endsWith('.jpg')).sort();
  // Motion energy: mean absolute difference of consecutive frames at 96 px grey.
  const grey = [];
  for (const f of files) grey.push(await sharp(join(dir, 'f', f)).resize({ width: 96 }).greyscale().raw().toBuffer());
  const frames = files.map((f, i) => {
    let diff = 0;
    if (i) for (let p = 0; p < grey[i].length; p++) diff += Math.abs(grey[i][p] - grey[i - 1][p]);
    return { n: i + 1, file: f, ms: Math.round((i * 1000) / meta.fps), diff: i ? +(diff / grey[i].length).toFixed(2) : 0 };
  });
  const diffs = frames.slice(1).map((f) => f.diff);
  const mean = diffs.reduce((a, b) => a + b, 0) / diffs.length;
  const sd = Math.sqrt(diffs.reduce((a, b) => a + (b - mean) ** 2, 0) / diffs.length);
  const cuts = frames.filter((f) => f.n > 1 && f.diff > mean + 3 * sd && f.diff > 6).map((f) => ({ n: f.n, ms: f.ms, diff: f.diff }));
  writeFileSync(join(dir, 'energy.csv'), 'frame,ms,diff\n' + frames.map((f) => `${f.n},${f.ms},${f.diff}`).join('\n'));
  writeFileSync(join(dir, 'meta.json'), JSON.stringify({ id, source: src, ...meta, extractedFrames: frames.length, meanDiff: +mean.toFixed(2), sdDiff: +sd.toFixed(2), likelyCuts: cuts }, null, 2));
  // Overview sheets: about 36 evenly spaced frames, 4 x 3 per sheet.
  const step = Math.max(1, Math.ceil(frames.length / 36));
  const picks = frames.filter((_, i) => i % step === 0);
  const portrait = meta.height > meta.width;
  const cols = 4;
  const rows = 3;
  for (let s = 0; s * cols * rows < picks.length; s++) {
    await sheet(picks.slice(s * cols * rows, (s + 1) * cols * rows), {
      dir, outFile: join(dir, `overview-${String(s + 1).padStart(2, '0')}.jpg`), cols, rows, tileW: portrait ? 300 : 440,
      label: (fr) => `#${fr.n}  ${fr.ms} ms  d=${fr.diff}`,
    });
  }
  console.log(JSON.stringify({ id, dir, ...meta, extractedFrames: frames.length, overviewEveryNth: step, likelyCuts: cuts.length }, null, 1));
}

async function windowSheets(id, startMs, endMs, every = 1, cols = 3, rows = 2) {
  const dir = join(ROOT, id);
  const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
  const csv = readFileSync(join(dir, 'energy.csv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split(',').map(Number));
  const frames = csv.filter(([, ms]) => ms >= startMs && ms <= endMs).map(([n, ms, diff]) => ({ n, ms, diff, file: `${String(n).padStart(4, '0')}.jpg` }));
  const picks = frames.filter((_, i) => i % every === 0);
  const portrait = meta.height > meta.width;
  const per = cols * rows;
  for (let s = 0; s * per < picks.length; s++) {
    const out = join(dir, `window-${startMs}-${endMs}-${String(s + 1).padStart(2, '0')}.jpg`);
    await sheet(picks.slice(s * per, (s + 1) * per), { dir, outFile: out, cols, rows, tileW: portrait ? 380 : 620, label: (fr) => `#${fr.n}  ${fr.ms} ms  d=${fr.diff}` });
    console.log(out);
  }
}

async function zoom(id, frameNo, x, y, w, h, scale = 2) {
  const dir = join(ROOT, id);
  const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
  const t = ((frameNo - 1) / meta.fps).toFixed(3);
  const tmp = join(dir, `zoom-${frameNo}-full.png`);
  run(FFMPEG, ['-v', 'error', '-y', '-ss', t, '-i', join(dir, 'source.mp4'), '-frames:v', '1', tmp]);
  const out = join(dir, `zoom-${frameNo}-${x}-${y}.png`);
  await sharp(tmp).extract({ left: +x, top: +y, width: +w, height: +h }).resize({ width: Math.round(+w * +scale) }).toFile(out);
  console.log(out);
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'prepare') await prepare(args[0], args[1]);
else if (cmd === 'window') await windowSheets(args[0], +args[1], +args[2], +(args[3] ?? 1), +(args[4] ?? 3), +(args[5] ?? 2));
else if (cmd === 'zoom') await zoom(...args);
else {
  console.error('usage: framelab.mjs prepare <id> <url-or-file> | window <id> <startMs> <endMs> [every] [cols] [rows] | zoom <id> <frame> <x> <y> <w> <h> [scale]');
  process.exit(1);
}
