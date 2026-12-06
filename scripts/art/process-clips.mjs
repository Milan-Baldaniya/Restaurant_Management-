#!/usr/bin/env node
// Art ingest for CLIPS: turns the owner's Flow clips (MP4, 8 s, native 9:16, with an audio bed and a visible Veo mark near the bottom-right) into what the
// website serves (docs/website/assets/art-pipeline.md has the full guide).
//
//   node scripts/art/process-clips.mjs                         every A##_name.mp4 in  C:\Users\<you>\Downloads\flow test\n0\   (--src or ART_SRC)
//   node scripts/art/process-clips.mjs --frames 12 --start 0.5 writes into   public/site/art/clips/<name>/            (--out or ART_OUT)
// (`npm run art:clips` is the same; in PowerShell flags after it need the `--` quoted, so call node directly there.)
//
// Which files: A, two digits, an underscore, a name, .mp4 (A44_clip_t2.mp4, A45_..., A46_...; docs/website/design/film-script.md). The clip's name on the site is the
// file stem in lower case (a44_clip_t2). Other .mp4 files are only reported. For every clip it:
//   1. ffprobes it and REFUSES a landscape clip (16:9): a centre crop to 9:16 kills the story (the head falls outside the window);
//   2. trims to --start/--end (default: the whole clip);
//   3. crops the bottom-right mark OFF by a zoom crop (--overscan 0.08, never inpainted, never blurred: only cropped away, so SynthID stays), keeping 9:16
//      and never larger than 720x1280 (never upscaled);
//   4. strips the audio (or keeps it with --audio), encodes H.264 (CRF 24, preset slow, yuv420p, +faststart) and WebM VP9 (CRF 34);
//   5. extracts a poster WebP (the first frame of what was encoded) with a 24 px blurred LQIP;
//   6. with --frames <fps> (12 is enough for scrolling) writes WebP frames f0001.webp, f0002.webp, ... for scroll scrubbing: the clips have one I-frame, so
//      seeking a <video> back and forth stalls, and frames do not;
//   7. writes the manifest entry (sizes, crop, warnings, the source's sha1, the date) and a row in docs/website/assets/licence-register.md.
// The source folder is OUTSIDE git and is only read. A check image of the crop (the kept window and the mark box on the source frame) goes to scratch-art/checks/.
import { execFile, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, open, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import {
  CLIP_FILE,
  DEFAULT_OUT,
  DEFAULT_SRC,
  PIPELINE_VERSION,
  REPO_ROOT,
  SLOT_ID,
  appendRegister,
  assertFolder,
  assetIdOf,
  formatBytes,
  listFolder,
  loadSharp,
  numberFlag,
  parseCli,
  planCrop,
  readManifest,
  registerPathFor,
  removeStale,
  round,
  sha1Of,
  slotIdOf,
  splitList,
  todayLocal,
  tokenMatches,
  toolName,
  updateManifest,
} from './lib.mjs';
import { meanColor } from './analyse.mjs';

const run = promisify(execFile);

const H264 = { crf: 24, preset: 'slow', profile: 'high', level: '4.0', gop: 48 };
const VP9 = { crf: 34, cpuUsed: 2, deadline: 'good', gop: 48 };
const MAX = { width: 720, height: 1280 };
const POSTER = { quality: 82, effort: 5 };
const FRAME = { quality: 78, compression: 5 };

const USAGE = `Usage: node scripts/art/process-clips.mjs [options]

Processes every file named A##_name.mp4 (A44_clip_t2.mp4) in the source folder. The clip's name is the file name in lower case without .mp4 (a44_clip_t2).

  --src <folder>        where the .mp4 files are (default: ART_SRC or ~/Downloads/flow test/n0)
  --out <folder>        where the processed art goes (default: public/site/art; each clip gets clips/<name>/)
  --only a44,a46_x      only these (a whole clip name, or just the asset number like A44)
  --expect A44,A45,A46  warn about any of these that is missing (default: expect nothing)
  --start <s> --end <s> trim, in seconds, for every clip of this run (default: the whole clip; use --only to trim one clip)
  --overscan <0..0.5>   zoom crop that takes the corner mark off (default 0.08 = 8%)
  --anchor top|tl|tr|center  where the cut falls: top (default: all of it on the bottom, half on each side), tl (bottom and right), tr (bottom and left), center (a plain zoom)
  --mark-box 160x80     the corner box (px from the corner, at the source's size) that must end up cropped away; a warning is printed if it is not
  --audio               KEEP the sound (D-37: the owner wants the clips' sound on): AAC in the MP4, Opus in the WebM, loudness-normalised to -26 LUFS; default strips it
  --frames <fps>        also write WebP frames at this rate (12 is enough) into clips/<name>/f0001.webp ... for scroll scrubbing
  --frame-width <px>    width of those frames (default 540, never larger than the clip)
  --tool veo|omni|"text"  what made the clips, for the licence register (default veo = Flow Veo 3.1 Lite)
  --force               process again even if the source and the options are unchanged
  --no-preview          do not write the crop check image
  --checks <folder>     where the check image goes (default: scratch-art/checks, git-ignored)
  --register <file>     licence register to append to (default: docs/website/assets/licence-register.md; a file inside --out when --out is not the default)
  --no-register         do not touch the licence register

ffmpeg and ffprobe are found on PATH, in %LOCALAPPDATA%\\Microsoft\\WinGet\\Links, or from FFMPEG_PATH / FFPROBE_PATH.
`;

const values = parseCli(
  {
    src: { type: 'string' },
    out: { type: 'string' },
    only: { type: 'string' },
    expect: { type: 'string' },
    start: { type: 'string' },
    end: { type: 'string' },
    overscan: { type: 'string' },
    anchor: { type: 'string' },
    'mark-box': { type: 'string' },
    frames: { type: 'string' },
    'frame-width': { type: 'string' },
    tool: { type: 'string' },
    audio: { type: 'boolean' },
    force: { type: 'boolean' },
    'no-preview': { type: 'boolean' },
    checks: { type: 'string' },
    register: { type: 'string' },
    'no-register': { type: 'boolean' },
  },
  USAGE,
  { lists: ['only', 'expect'] },
);

const srcDir = resolve(values.src ?? DEFAULT_SRC);
const outDir = resolve(values.out ?? DEFAULT_OUT);
const only = values.only ? splitList(values.only) : null;
const expected = values.expect ? splitList(values.expect) : [];
const startFlag = numberFlag(values, 'start', 0, { min: 0, max: 3600 });
const endFlag = values.end === undefined ? null : numberFlag(values, 'end', 0, { min: 0.1, max: 3600 });
const overscan = numberFlag(values, 'overscan', 0.08, { min: 0, max: 0.5 });
const keepAudio = Boolean(values.audio);
const anchor = values.anchor ?? 'top';
if (!['top', 'tl', 'tr', 'center'].includes(anchor)) {
  console.error(`--anchor must be top, tl, tr or center (got "${anchor}")`);
  process.exit(2);
}
const markMatch = /^(\d+)x(\d+)$/.exec(values['mark-box'] ?? '160x80');
if (!markMatch) {
  console.error('--mark-box must look like 160x80 (width x height in source pixels)');
  process.exit(2);
}
const markBox = { width: Number(markMatch[1]), height: Number(markMatch[2]) };
const framesFps = values.frames === undefined ? 0 : numberFlag(values, 'frames', 12, { min: 1, max: 60 });
const frameWidth = numberFlag(values, 'frame-width', 540, { min: 120, max: 1280 });
const checksDir = resolve(values.checks ?? (outDir === resolve(DEFAULT_OUT) ? join(REPO_ROOT, 'scratch-art', 'checks') : join(outDir, '_checks')));

// ---------------------------------------------------------------------------------------------------------------------------------------------
// ffmpeg and ffprobe

function findTool(name) {
  const candidates = [process.env[`${name.toUpperCase()}_PATH`], name];
  if (process.env.LOCALAPPDATA) candidates.push(join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links', `${name}.exe`));
  for (const candidate of candidates.filter(Boolean)) {
    const result = spawnSync(candidate, ['-version'], { windowsHide: true });
    if (result.status === 0) return candidate;
  }
  return null;
}

const ffmpeg = findTool('ffmpeg');
const ffprobe = findTool('ffprobe');
if (!ffmpeg || !ffprobe) {
  console.error('ffmpeg and ffprobe were not found. Install them (winget install Gyan.FFmpeg), or set FFMPEG_PATH and FFPROBE_PATH, then open a NEW terminal.');
  process.exit(1);
}

const FFMPEG_BASE = ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y'];

async function ff(args, options = {}) {
  try {
    return await run(ffmpeg, [...FFMPEG_BASE, ...args], { maxBuffer: 512 * 1024 * 1024, windowsHide: true, ...options });
  } catch (error) {
    const detail = String(error.stderr ?? '').trim().split('\n').slice(-6).join('\n');
    throw new Error(`ffmpeg failed: ${detail || error.message}`);
  }
}

async function probe(file) {
  const { stdout } = await run(ffprobe, ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file], { maxBuffer: 16 * 1024 * 1024, windowsHide: true, encoding: 'utf8' });
  const data = JSON.parse(stdout);
  const video = data.streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  if (!video) throw new Error('there is no video stream in this file');
  let rotation = 0;
  for (const side of video.side_data_list ?? []) if (typeof side.rotation === 'number') rotation = side.rotation;
  if (video.tags?.rotate) rotation = Number(video.tags.rotate) || rotation;
  const swap = Math.abs(rotation) % 180 === 90;
  const [num, den] = String(video.r_frame_rate ?? '0/1').split('/').map(Number);
  const [sarW, sarH] = String(video.sample_aspect_ratio ?? '1:1').split(':').map(Number);
  return {
    width: swap ? video.height : video.width,
    height: swap ? video.width : video.height,
    rotation,
    fps: den ? round(num / den, 3) : null,
    durationSec: Number(video.duration ?? data.format?.duration ?? 0),
    codec: video.codec_name,
    pixFmt: video.pix_fmt,
    squarePixels: !sarW || !sarH || sarW === sarH,
    audioStreams: data.streams.filter((s) => s.codec_type === 'audio').length,
    colour: { space: video.color_space ?? null, primaries: video.color_primaries ?? null, transfer: video.color_transfer ?? null, range: video.color_range ?? null },
  };
}

/** True when the MP4's `moov` box comes before its `mdat` (the file starts playing before it has all downloaded). */
async function hasFaststart(file) {
  const handle = await open(file, 'r');
  try {
    let offset = 0;
    const head = Buffer.alloc(16);
    for (let i = 0; i < 16; i++) {
      const { bytesRead } = await handle.read(head, 0, 16, offset);
      if (bytesRead < 8) return false;
      let size = head.readUInt32BE(0);
      const type = head.toString('latin1', 4, 8);
      if (type === 'moov') return true;
      if (type === 'mdat') return false;
      if (size === 1) size = Number(head.readBigUInt64BE(8));
      if (size < 8) return false;
      offset += size;
    }
    return false;
  } finally {
    await handle.close();
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------------------

const optionsKeyFor = () =>
  sha1Of(Buffer.from(JSON.stringify({ v: PIPELINE_VERSION, start: startFlag, end: endFlag, overscan, anchor, markBox, keepAudio, framesFps, frameWidth, H264, VP9, MAX, POSTER, FRAME }))).slice(0, 12);

/** Why a clip is not accepted, or null. Only (nearly) 9:16 is accepted: Flow makes 9:16 or 16:9, and cropping a 16:9 clip to 9:16 cuts the story. */
function refusal(fileName, info) {
  const ratio = info.width / info.height;
  const target = 9 / 16;
  if (ratio > target * 1.12) {
    const kept = Math.round((100 * target) / ratio);
    return (
      `${fileName} is ${info.width}x${info.height}${ratio >= 1 ? ' (landscape)' : ''}, not 9:16. A centre crop to 9:16 would keep only the middle ${kept}% of the width and cut the story ` +
      '(in the calibration clip the whole head fell outside the 9:16 window). Make the clip natively in 9:16 in Flow (aspect ratio 9:16, first frame = the native 9:16 still) and drop that file here.'
    );
  }
  if (!info.squarePixels) return `${fileName} has non-square pixels (sample aspect ratio), which this script does not handle`;
  return null;
}

async function wipeClipFolder(dir) {
  let names = [];
  try {
    names = await readdir(dir);
  } catch {
    return;
  }
  await Promise.all(names.filter((n) => /^(f\d+\.webp|poster\.webp|[A-Za-z0-9_-]+\.(mp4|webm)(\.part)?)$/.test(n)).map((n) => rm(join(dir, n), { force: true })));
}

/** Writes scratch-art/checks/<name>-crop.png: the source frame with the kept window (green) and the mark box that must be cropped away (red). */
async function writeCropPreview(sharp, name, sourceFile, info, start, plan) {
  const { stdout } = await ff(['-ss', String(start), '-i', sourceFile, '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'], { encoding: 'buffer' });
  const width = Math.min(540, info.width);
  const scale = width / info.width;
  const height = Math.round(info.height * scale);
  const w = plan.window;
  const box = plan.markBox;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect x="${(info.width - box.width) * scale}" y="${(info.height - box.height) * scale}" width="${box.width * scale}" height="${box.height * scale}" fill="#e5322d" fill-opacity="0.35" stroke="#e5322d" stroke-width="2"/>
    <rect x="${w.x * scale}" y="${w.y * scale}" width="${w.width * scale}" height="${w.height * scale}" fill="none" stroke="#2f9e44" stroke-width="3"/></svg>`;
  await mkdir(checksDir, { recursive: true });
  await sharp(stdout).resize({ width, height, fit: 'fill' }).composite([{ input: Buffer.from(svg), left: 0, top: 0 }]).png().toFile(join(checksDir, `${name}-crop.png`));
}

async function processClip(sharp, name, realName, file, manifest) {
  const bytes = await readFile(file);
  const sha1 = sha1Of(bytes);
  const info = await probe(file);
  const why = refusal(realName, info);
  if (why) return { status: 'refused', message: why };

  const start = startFlag;
  let end = endFlag ?? info.durationSec;
  const notes = [];
  if (start >= info.durationSec) throw new Error(`--start ${start} is not before the end of the clip (${info.durationSec.toFixed(2)} s)`);
  if (end > info.durationSec) {
    if (endFlag !== null) notes.push(`--end ${endFlag} is past the end of the clip, using ${info.durationSec.toFixed(2)} s`);
    end = info.durationSec;
  }
  if (end <= start) throw new Error('--end must be after --start');
  const duration = round(end - start, 3);

  const plan = planCrop(info.width, info.height, { overscan, anchor, maxWidth: MAX.width, maxHeight: MAX.height, markBox });
  const optionsKey = optionsKeyFor();
  const clipDir = join(outDir, 'clips', name);
  const existing = manifest.clips[name];
  if (
    !values.force &&
    existing?.source?.sha1 === sha1 &&
    existing.meta?.optionsKey === optionsKey &&
    [existing.files?.mp4?.file, existing.files?.webm?.file, existing.poster?.file].every((f) => f && existsSync(join(outDir, f)))
  ) {
    return { status: 'unchanged', entry: existing };
  }

  const warnings = [...notes];
  const ratio = info.width / info.height;
  if (ratio > (9 / 16) * 1.03) warnings.push(`the clip is ${info.width}x${info.height}, a little wider than 9:16: the window keeps full height and loses ${round(100 * (1 - 9 / 16 / ratio), 1)}% of the width`);
  if (ratio < 9 / 16 / 1.03) warnings.push(`the clip is ${info.width}x${info.height}, taller than 9:16: the window keeps full width and the extra ${round(100 * (1 - ratio / (9 / 16)), 1)}% of the height is cut from the bottom`);
  if (info.width < 540) warnings.push(`the clip is only ${info.width} px wide: it will look soft on a phone`);
  if (!plan.markCleared) {
    warnings.push(
      `the crop does NOT clear a ${markBox.width}x${markBox.height} mark box (it cuts ${plan.cutPx.bottom} px at the bottom and ${plan.cutPx.right} px at the right): the AI mark may still show; try --overscan ${plan.suggestedOverscan}`,
    );
  }
  if (info.audioStreams > 0) notes.push(keepAudio ? 'audio kept (AAC / Opus, loudnorm -26 LUFS)' : `audio stripped (${info.audioStreams} audio stream${info.audioStreams > 1 ? 's' : ''} in the source)`);

  await wipeClipFolder(clipDir);
  await mkdir(clipDir, { recursive: true });
  const filter = [`crop=${plan.window.width}:${plan.window.height}:${plan.window.x}:${plan.window.y}`, plan.output.scaled ? `scale=${plan.output.width}:${plan.output.height}:flags=lanczos` : null, 'setsar=1']
    .filter(Boolean)
    .join(',');
  const input = [...(start > 0 ? ['-ss', String(start)] : []), '-i', file, '-t', String(duration)];
  // The same picture for every output: video only, no metadata, deterministic (bitexact), cropped and scaled by the one filter chain.
  const sound = keepAudio && info.audioStreams > 0;
  const common = [...input, '-map', '0:v:0', ...(sound ? ['-map', '0:a:0', '-af', 'loudnorm=I=-26:TP=-2:LRA=11'] : ['-an']), '-sn', '-dn', '-map_metadata', '-1', '-vf', filter, '-pix_fmt', 'yuv420p', '-fflags', '+bitexact', '-flags:v', '+bitexact'];
  const timings = {};
  const timed = async (label, work) => {
    const began = performance.now();
    const result = await work();
    timings[label] = ((performance.now() - began) / 1000).toFixed(1);
    return result;
  };

  const mp4Path = join(clipDir, `${name}.mp4`);
  const webmPath = join(clipDir, `${name}.webm`);
  await timed('mp4', async () => {
    await ff([...common, '-c:v', 'libx264', '-preset', H264.preset, '-crf', String(H264.crf), '-profile:v', H264.profile, '-level:v', H264.level, '-g', String(H264.gop), ...(sound ? ['-c:a', 'aac', '-b:a', '96k'] : []), '-movflags', '+faststart', '-f', 'mp4', `${mp4Path}.part`]);
    await rename(`${mp4Path}.part`, mp4Path);
  });
  await timed('webm', async () => {
    await ff([...common, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', String(VP9.crf), '-row-mt', '1', '-deadline', VP9.deadline, '-cpu-used', String(VP9.cpuUsed), '-g', String(VP9.gop), ...(sound ? ['-c:a', 'libopus', '-b:a', '64k'] : []), '-f', 'webm', `${webmPath}.part`]);
    await rename(`${webmPath}.part`, webmPath);
  });

  // What was really written (not what was asked for): size, length, no audio, fast start.
  const written = await probe(mp4Path);
  if (!sound && written.audioStreams !== 0) throw new Error('the encoded MP4 still has an audio stream');
  if (sound && written.audioStreams !== 1) throw new Error('the encoded MP4 lost its audio stream');
  const faststart = await hasFaststart(mp4Path);
  if (!faststart) warnings.push('the MP4 does not have its index at the front (no faststart): it will not start before it has downloaded');

  const poster = await timed('poster', async () => {
    const { stdout } = await ff(['-i', mp4Path, '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'], { encoding: 'buffer' });
    const webp = await sharp(stdout).webp(POSTER).toBuffer();
    const tiny = await sharp(stdout).resize({ width: 24, kernel: 'lanczos3' }).blur(0.8).webp({ quality: 40, effort: 6 }).toBuffer();
    const { data, info: size } = await sharp(stdout).resize({ width: 24 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    await writeFile(join(clipDir, 'poster.webp'), webp);
    return {
      file: `clips/${name}/poster.webp`,
      width: written.width,
      height: written.height,
      bytes: webp.length,
      lqip: `data:image/webp;base64,${tiny.toString('base64')}`,
      meanColor: meanColor(data, size.channels, size.width * size.height).hex,
    };
  });

  let frames = null;
  if (framesFps > 0) {
    const width = Math.min(frameWidth, written.width);
    await timed('frames', () =>
      ff(['-i', mp4Path, '-an', '-vf', `fps=${framesFps},scale=${width}:-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', String(FRAME.quality), '-compression_level', String(FRAME.compression), '-start_number', '1', join(clipDir, 'f%04d.webp')]),
    );
    const names = (await readdir(clipDir)).filter((n) => /^f\d{4}\.webp$/.test(n)).sort();
    if (names.length === 0) throw new Error('no frames were written');
    let total = 0;
    for (const n of names) total += (await stat(join(clipDir, n))).size;
    const first = await sharp(join(clipDir, names[0])).metadata();
    frames = { dir: `clips/${name}`, count: names.length, fps: framesFps, width: first.width, height: first.height, digits: 4, bytes: total };
  }

  const mp4Size = (await stat(mp4Path)).size;
  const webmSize = (await stat(webmPath)).size;
  const entry = {
    name,
    assetId: assetIdOf(name),
    kind: 'clip',
    ingestedAt: todayLocal(),
    source: { file: realName, sha1, bytes: bytes.length, width: info.width, height: info.height, fps: info.fps, durationSec: round(info.durationSec, 3), codec: info.codec, hadAudio: info.audioStreams > 0, colour: info.colour },
    audioKept: keepAudio && info.audioStreams > 0,
    trim: { startSec: start, endSec: round(end, 3), durationSec: duration },
    crop: plan,
    width: written.width,
    height: written.height,
    durationSec: round(written.durationSec, 3),
    fps: written.fps,
    files: {
      mp4: { file: `clips/${name}/${name}.mp4`, bytes: mp4Size, codec: 'h264', ...H264, faststart },
      webm: { file: `clips/${name}/${name}.webm`, bytes: webmSize, codec: 'vp9', ...VP9 },
    },
    poster,
    frames,
    meta: { optionsKey, timings, notes, warnings },
  };
  if (!values['no-preview']) await writeCropPreview(sharp, name, file, info, start, plan).catch((error) => warnings.push(`the crop preview was not written (${error.message})`));
  return { status: 'done', entry, warnings };
}

function printEntry(entry) {
  const mb = (n) => formatBytes(n);
  console.log(
    `  ${entry.name.padEnd(18)} ${entry.source.width}x${entry.source.height} ${entry.source.durationSec}s -> ${entry.width}x${entry.height} ${entry.durationSec}s  ` +
      `mp4 ${mb(entry.files.mp4.bytes)}  webm ${mb(entry.files.webm.bytes)}  poster ${mb(entry.poster.bytes)}` +
      (entry.frames ? `  frames ${entry.frames.count} @ ${entry.frames.fps} fps, ${entry.frames.width}x${entry.frames.height}, ${mb(entry.frames.bytes)}` : '  (no frames: add --frames 12 for scroll scrubbing)'),
  );
  const cut = entry.crop.cutPx;
  console.log(
    `      crop ${entry.crop.window.width}x${entry.crop.window.height} at ${entry.crop.window.x},${entry.crop.window.y} (cut: left ${cut.left}, right ${cut.right}, top ${cut.top}, bottom ${cut.bottom} px; ` +
      `${entry.crop.markCleared ? 'the corner mark box is cropped away' : 'MARK BOX NOT CLEARED'}); audio ${entry.source.hadAudio ? (keepAudio ? 'kept' : 'stripped') : 'none'}`,
  );
  for (const w of entry.meta.warnings ?? []) console.log(`      WARNING: ${w}`);
}

async function main() {
  await assertFolder(srcDir, 'Source');
  const sharp = await loadSharp();
  const names = await listFolder(srcDir);
  await removeStale(outDir, /\.\d+\.tmp$/, new Set()); // leftovers of a run that was stopped half-way
  const register = registerPathFor(values, outDir);
  const tool = toolName(values, 'veo');

  const matching = [...names.values()].filter((n) => CLIP_FILE.test(n)).sort();
  const ignored = [...names.values()].filter((n) => /\.mp4$/i.test(n) && !CLIP_FILE.test(n));
  const clips = matching.map((real) => ({ real, name: slotIdOf(real) }));
  const selected = clips.filter((clip) => !only || only.some((token) => tokenMatches(clip.name, token)));
  const noMatch = (only ?? []).filter((token) => !clips.some((clip) => tokenMatches(clip.name, token)));
  console.log(`Source  ${srcDir}`);
  console.log(`Output  ${join(outDir, 'clips')}`);
  console.log(`Crop    overscan ${overscan}, anchor ${anchor}, mark box ${markBox.width}x${markBox.height}; max ${MAX.width}x${MAX.height}; frames ${framesFps ? `${framesFps} fps` : 'off'}`);
  console.log(`Found   ${clips.length} clip(s) named A##_name.mp4${only ? `, ${selected.length} selected by --only` : ''}`);
  console.log('');

  const results = [];
  const registerRows = [];
  for (const { real, name } of selected) {
    if (!SLOT_ID.test(name)) {
      const message = `${real}: the name may use only letters, digits, _ and - (no spaces or brackets), because the site refers to it by name; rename it, for example A44_clip_t2.mp4`;
      console.log(`SKIPPED ${message}`);
      results.push({ name, status: 'refused', message });
      continue;
    }
    process.stdout.write(`${name} ... `);
    const began = performance.now();
    try {
      const manifest = await readManifest(outDir);
      const result = await processClip(sharp, name, real, join(srcDir, real), manifest);
      if (result.status === 'done') {
        await updateManifest(outDir, (m) => {
          m.clips[name] = result.entry;
        });
        registerRows.push({ slot: name, file: result.entry.source.file, sha1: result.entry.source.sha1, tool });
      }
      if (result.status === 'refused') console.log('REFUSED');
      else console.log(`${result.status === 'done' ? 'done' : 'unchanged (use --force to redo)'} in ${((performance.now() - began) / 1000).toFixed(1)} s`);
      results.push({ name, ...result });
    } catch (error) {
      console.log('FAILED');
      console.error(`  ${name}: ${error.message}`);
      results.push({ name, status: 'error', message: error.message });
    }
  }

  if (register && registerRows.length) {
    const { added, skipped } = await appendRegister(register, registerRows);
    console.log(`\nLicence register ${register}: ${added} row(s) added${skipped ? `, ${skipped} already there` : ''}`);
  }

  console.log('\n=== Summary ===');
  for (const result of results) {
    if (result.status === 'done' || result.status === 'unchanged') printEntry(result.entry);
    else if (result.status === 'refused') console.log(`  REFUSED ${result.message}`);
    else console.log(`  ERROR   ${result.name}: ${result.message}`);
  }
  if (expected.length) {
    const manifest = await readManifest(outDir);
    const absent = expected.filter((token) => !clips.some((clip) => tokenMatches(clip.name, token)));
    const lost = absent.filter((token) => !Object.keys(manifest.clips).some((id) => tokenMatches(id, token)));
    const earlier = absent.filter((token) => !lost.includes(token));
    if (lost.length) console.log(`\nEXPECTED BUT MISSING (${lost.length}; not in the source folder and not ingested before): ${lost.join(', ')}`);
    if (earlier.length) console.log(`Expected, not in the source folder now but ingested earlier (kept): ${earlier.join(', ')}`);
    if (!lost.length && !earlier.length) console.log(`\nAll ${expected.length} expected id(s) are present.`);
  }
  if (noMatch.length) console.log(`\n--only matched no file: ${noMatch.join(', ')}`);
  if (ignored.length) console.log(`Ignored (not named A##_name.mp4; rename a file to use it): ${ignored.join(', ')}`);
  if (!values['no-preview'] && results.some((r) => r.status === 'done')) console.log(`\nCrop check images (source frame, kept window in green, mark box in red): ${checksDir}`);
  if (results.length === 0) {
    console.log(`\nNothing to do: no A##_name.mp4 file${only ? ' matching --only' : ''} in ${srcDir}.`);
    return 1;
  }
  return results.some((r) => r.status === 'refused' || r.status === 'error') ? 1 : 0;
}

process.exitCode = await main();
