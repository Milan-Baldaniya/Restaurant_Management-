// The art manifest of the public website: what scripts/art/ (process-stills.mjs, process-clips.mjs) wrote to public/site/art/manifest.json, read on the
// SERVER. The site never imports the JSON directly: when the file is missing (nothing has been ingested yet), unreadable or malformed, the loader hands
// back an empty manifest, so every slot renders its stand-in and the site always builds.
//
// SERVER ONLY: this module reads a file with node:fs, so import it from server components (Plate.tsx does). Client components (Clip.tsx) take the resolved
// `ClipView` as a prop and only `import type` from here (type imports vanish at build time).
//
// The parsing functions are pure (no file access) so tests/unit/art-manifest.test.mjs can check them; only `loadManifest()` without an argument touches disk.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Where public/site/art/ is served from. The manifest stores bare file names; they are joined to this. */
export const ART_BASE = '/site/art';

export type ArtFormat = 'avif' | 'webp';

export interface ArtFile {
  format: ArtFormat;
  width: number;
  height: number;
  /** File name inside the art folder, for example `a07_owner_state_weighing-768.webp`. */
  file: string;
  bytes: number;
}

/** A still: one picture at several widths in two formats, with a tiny blurred placeholder. */
export interface ArtSlot {
  /** The slot id: the source file's name in lower case without the extension, for example `a11_plate_empty` (from `A11_plate_empty.png`). */
  id: string;
  /** The asset number of docs/website/design/film-script.md (`A11`, `A20b`), or null for a file that is not named that way. */
  assetId: string | null;
  width: number;
  height: number;
  files: ArtFile[];
  /** `data:image/webp;base64,...`, about 24 px wide, or null (pictures with transparency have none). */
  lqip: string | null;
  meanColor: string | null;
  hasAlpha: boolean;
  ingestedAt: string | null;
  sourceSha1: string | null;
}

export interface ArtFrames {
  /** Folder of the frame sequence, relative to the art folder (`clips/a44_clip_t2`); files are f0001.webp, f0002.webp, ... */
  dir: string;
  count: number;
  fps: number;
  width: number;
  height: number;
  digits: number;
}

/** A clip: a muted H.264 and a VP9 file, a poster (its first frame) and, if it was made with --frames, a WebP frame sequence for scroll scrubbing. */
export interface ArtClip {
  /** The clip's name: its source file's name in lower case without .mp4, for example `a44_clip_t2`. */
  name: string;
  assetId: string | null;
  width: number;
  height: number;
  durationSec: number;
  mp4: string | null;
  webm: string | null;
  poster: { file: string; width: number; height: number; lqip: string | null } | null;
  frames: ArtFrames | null;
  ingestedAt: string | null;
  sourceSha1: string | null;
}

export interface ArtManifest {
  version: 1;
  generatedAt: string | null;
  base: string;
  slots: Record<string, ArtSlot>;
  clips: Record<string, ArtClip>;
}

/** What `<Plate>` needs, with every URL resolved. */
export interface PlateView {
  id: string;
  width: number;
  height: number;
  /** The fallback `<img src>`: the largest WebP (or AVIF when there is no WebP). */
  src: string;
  /** `srcset` strings (`url 480w, url 768w, ...`), null when the slot has no file of that format. */
  avif: string | null;
  webp: string | null;
  lqip: string | null;
  hasAlpha: boolean;
}

export interface ClipFramesView {
  /** Public folder of the frames, for example `/site/art/clips/a44_clip_t2`. */
  dir: string;
  count: number;
  fps: number;
  width: number;
  height: number;
  digits: number;
}

/** What `<Clip>` needs, with every URL resolved. Plain data, so a server component can pass it to the client component. */
export interface ClipView {
  name: string;
  width: number;
  height: number;
  durationSec: number;
  mp4: string | null;
  webm: string | null;
  poster: string | null;
  posterLqip: string | null;
  frames: ClipFramesView | null;
}

export function emptyManifest(): ArtManifest {
  return { version: 1, generatedAt: null, base: ART_BASE, slots: {}, clips: {} };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Parsing: tolerant. A bad entry is dropped on its own; the rest of the manifest still works, and the dropped slot shows its stand-in.

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const positive = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null);
const text = (value: unknown): string | null => (typeof value === 'string' && value.length > 0 ? value : null);
/** A relative file name made of letters, digits, `_`, `-`, `.` and `/`, never `..`: it is joined into a URL, so a damaged manifest cannot point elsewhere. */
const SAFE_FILE = /^(?!.*\.\.)[A-Za-z0-9_\-./]+$/;
const file = (value: unknown): string | null => {
  const name = text(value);
  return name && SAFE_FILE.test(name) && !name.startsWith('/') ? name : null;
};
const LQIP = /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;
const lqip = (value: unknown): string | null => (typeof value === 'string' && LQIP.test(value) ? value : null);
const assetId = (value: unknown): string | null => (typeof value === 'string' && /^A\d{2}[a-z]?$/.test(value) ? value : null);

function parseArtFile(raw: unknown): ArtFile | null {
  if (!isRecord(raw)) return null;
  const width = positive(raw.width);
  const height = positive(raw.height);
  const name = file(raw.file);
  if ((raw.format !== 'avif' && raw.format !== 'webp') || !width || !height || !name) return null;
  return { format: raw.format, width, height, file: name, bytes: typeof raw.bytes === 'number' ? raw.bytes : 0 };
}

function parseSlot(id: string, raw: unknown): ArtSlot | null {
  if (!isRecord(raw) || !Array.isArray(raw.files)) return null;
  const files = raw.files.map(parseArtFile).filter((entry): entry is ArtFile => entry !== null);
  if (files.length === 0) return null;
  const widest = files.reduce((best, entry) => (entry.width > best.width ? entry : best), files[0]);
  const meta = isRecord(raw.meta) ? raw.meta : {};
  const source = isRecord(raw.source) ? raw.source : {};
  return {
    id,
    assetId: assetId(raw.assetId),
    width: widest.width,
    height: widest.height,
    files,
    lqip: lqip(raw.lqip),
    meanColor: typeof meta.meanColor === 'string' && /^#[0-9a-f]{6}$/i.test(meta.meanColor) ? meta.meanColor : null,
    hasAlpha: meta.hasAlpha === true,
    ingestedAt: text(raw.ingestedAt),
    sourceSha1: text(source.sha1),
  };
}

function parseClip(name: string, raw: unknown): ArtClip | null {
  if (!isRecord(raw)) return null;
  const width = positive(raw.width);
  const height = positive(raw.height);
  const files = isRecord(raw.files) ? raw.files : {};
  const mp4 = isRecord(files.mp4) ? file(files.mp4.file) : null;
  const webm = isRecord(files.webm) ? file(files.webm.file) : null;
  if (!width || !height || (!mp4 && !webm)) return null;
  const posterRaw = isRecord(raw.poster) ? raw.poster : null;
  const posterFile = posterRaw ? file(posterRaw.file) : null;
  const framesRaw = isRecord(raw.frames) ? raw.frames : null;
  const frames =
    framesRaw && file(framesRaw.dir) && positive(framesRaw.count) && positive(framesRaw.fps) && positive(framesRaw.width) && positive(framesRaw.height)
      ? {
          dir: framesRaw.dir as string,
          count: framesRaw.count as number,
          fps: framesRaw.fps as number,
          width: framesRaw.width as number,
          height: framesRaw.height as number,
          digits: positive(framesRaw.digits) ?? 4,
        }
      : null;
  const source = isRecord(raw.source) ? raw.source : {};
  return {
    name,
    assetId: assetId(raw.assetId),
    width,
    height,
    durationSec: positive(raw.durationSec) ?? 8,
    mp4,
    webm,
    poster: posterRaw && posterFile ? { file: posterFile, width: positive(posterRaw.width) ?? width, height: positive(posterRaw.height) ?? height, lqip: lqip(posterRaw.lqip) } : null,
    frames,
    ingestedAt: text(raw.ingestedAt),
    sourceSha1: text(source.sha1),
  };
}

/** Anything that is not a version-1 manifest becomes an empty one. */
export function parseManifest(raw: unknown): ArtManifest {
  if (!isRecord(raw) || raw.version !== 1) return emptyManifest();
  const base = typeof raw.base === 'string' && /^\/[A-Za-z0-9_\-/]*$/.test(raw.base) ? raw.base.replace(/\/+$/, '') : ART_BASE;
  const manifest: ArtManifest = { version: 1, generatedAt: text(raw.generatedAt), base, slots: {}, clips: {} };
  if (isRecord(raw.slots)) {
    for (const [id, value] of Object.entries(raw.slots)) {
      const slot = parseSlot(id, value);
      if (slot) manifest.slots[id] = slot;
    }
  }
  if (isRecord(raw.clips)) {
    for (const [name, value] of Object.entries(raw.clips)) {
      const clip = parseClip(name, value);
      if (clip) manifest.clips[name] = clip;
    }
  }
  return manifest;
}

/** The text of a manifest file (or nothing) as a manifest: bad JSON, a byte-order mark's worth of trouble or no text at all give the empty one. */
export function parseManifestText(content: string | null | undefined): ArtManifest {
  if (!content) return emptyManifest();
  try {
    return parseManifest(JSON.parse(content.replace(/^﻿/, '')));
  } catch {
    return emptyManifest();
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Loading

function readManifestFile(): string {
  return readFileSync(join(process.cwd(), 'public', 'site', 'art', 'manifest.json'), 'utf8');
}

let cached: ArtManifest | null = null;

/**
 * The manifest, or an empty one when the file is missing or unreadable (so the site builds before any art exists). With no argument it reads
 * public/site/art/manifest.json: on every call in development (a fresh ingest shows up without a restart), once per process in production once it has
 * content. `read` lets a test hand in the file's text (or a function that throws, like a missing file does).
 */
export function loadManifest(read?: () => string): ArtManifest {
  if (read) {
    try {
      return parseManifestText(read());
    } catch {
      return emptyManifest();
    }
  }
  const production = process.env.NODE_ENV === 'production';
  if (production && cached) return cached;
  let manifest: ArtManifest;
  try {
    manifest = parseManifestText(readManifestFile());
  } catch {
    manifest = emptyManifest();
  }
  if (production && (Object.keys(manifest.slots).length > 0 || Object.keys(manifest.clips).length > 0)) cached = manifest;
  return manifest;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Views: what the components take, with URLs resolved.

/** The resolved description of a still for `<Plate>`, or null when the slot has no file yet (the component then draws a stand-in). */
export function plateView(manifest: ArtManifest, id: string): PlateView | null {
  const slot = manifest.slots[id];
  if (!slot) return null;
  const url = (name: string) => `${manifest.base}/${name}`;
  const srcSet = (format: ArtFormat) => {
    const files = slot.files.filter((entry) => entry.format === format).sort((a, b) => a.width - b.width);
    return files.length > 0 ? files.map((entry) => `${url(entry.file)} ${entry.width}w`).join(', ') : null;
  };
  const fallbackFormat: ArtFormat = slot.files.some((entry) => entry.format === 'webp') ? 'webp' : 'avif';
  const widest = slot.files.filter((entry) => entry.format === fallbackFormat).sort((a, b) => b.width - a.width)[0];
  return { id, width: widest.width, height: widest.height, src: url(widest.file), avif: srcSet('avif'), webp: srcSet('webp'), lqip: slot.lqip, hasAlpha: slot.hasAlpha };
}

/** The resolved description of a clip for `<Clip>`, or null when it has not been ingested. */
export function clipView(manifest: ArtManifest, name: string): ClipView | null {
  const clip = manifest.clips[name];
  if (!clip) return null;
  const url = (path: string) => `${manifest.base}/${path}`;
  return {
    name,
    width: clip.width,
    height: clip.height,
    durationSec: clip.durationSec,
    mp4: clip.mp4 ? url(clip.mp4) : null,
    webm: clip.webm ? url(clip.webm) : null,
    poster: clip.poster ? url(clip.poster.file) : null,
    posterLqip: clip.poster?.lqip ?? null,
    frames: clip.frames ? { ...clip.frames, dir: url(clip.frames.dir) } : null,
  };
}

/** URL of frame `n` (1-based) of a clip's frame sequence: `<dir>/f0001.webp`. */
export function frameUrl(frames: ClipFramesView, n: number): string {
  const index = Math.min(frames.count, Math.max(1, Math.round(n)));
  return `${frames.dir}/f${String(index).padStart(frames.digits, '0')}.webp`;
}

/**
 * True when the manifest has a usable entry for the slot, that is when `<Plate slot={slotId}>` will draw the picture and not a stand-in. False when the manifest
 * is missing, empty or damaged, or has no entry with a valid file for the slot. It reads the manifest only: it does not look for the image files on disk (the
 * ingest scripts write the manifest after the files, and a production function does not have `public/` on its disk); `npm run art:stills -- --report` lists
 * any file the manifest names that is not on disk. The sections use it to choose between the picture's layout and the stand-in's.
 */
export function hasSlot(slotId: string, manifest: ArtManifest = loadManifest()): boolean {
  return plateView(manifest, slotId) !== null;
}

/** The same for a clip: true when `getClip(name)` will give a clip with at least one video file. */
export function hasClip(name: string, manifest: ArtManifest = loadManifest()): boolean {
  return clipView(manifest, name) !== null;
}

/** Server-side shortcuts: `getPlate('a11_plate_empty')`, `getClip('a44_clip_t2')`. */
export const getPlate = (id: string): PlateView | null => plateView(loadManifest(), id);
export const getClip = (name: string): ClipView | null => clipView(loadManifest(), name);
