'use client';

import * as React from 'react';
import type { ClipView } from './manifest';
import { StandIn } from './StandIn';
import { motionAllowed } from '../motion/wobble';
import styles from './art.module.css';

// A clip of the public website: <Clip clip={getClip('a44_clip_t2')} alt="..." />, where the server component hands over `getClip` (src/site/art/manifest.ts).
// It is a muted, inline <video> with a poster that PLAYS WHEN IT SCROLLS INTO VIEW. The rules (design-site.md and docs/website/assets/art-pipeline.md):
//   - never any sound: the file has no audio track (scripts/art/process-clips.mjs strips it), the element is `muted`, and there are no controls;
//   - ONE decoder at a time: only one clip on the page plays; the one that is most on screen takes the turn, the one it replaces goes back to its poster;
//   - reduced motion is a path: under `prefers-reduced-motion: reduce` and `<html data-motion="static">` (the page's "Halka mode") nothing plays and nothing
//     is downloaded beyond the poster; flipping either while a clip plays puts it back on its poster at once;
//   - a clip longer than 5 s gets a visible pause button (WCAG 2.2.2, the site's "no auto motion longer than 5 s without a pause"); once the visitor pauses it,
//     it stays paused until he presses play;
//   - nothing plays in a hidden tab, and a data saver or a 2G connection does not pre-load.
// Without JS, or before the effect runs, the visitor sees the poster (the first frame), so the server HTML is already a finished picture.

/** A clip starts when this share of what can be seen of it is on screen... */
const START_RATIO = 0.5;
/** ...keeps its turn until less than this is left... */
const KEEP_RATIO = 0.15;
/** ...and another clip must be this much more visible to take the decoder from it (so two clips at the same height never flap). */
const SWITCH_MARGIN = 0.1;

export interface ClipCandidate {
  id: number;
  /** Share of the clip that is on screen, 0..1, measured against what is possible (a clip taller than the viewport can never be fully visible). */
  ratio: number;
  /** False for a clip the visitor paused, or while the tab is hidden: it may keep its turn but never starts by itself. */
  canStart: boolean;
}

/** Which clip owns the decoder: pure, so it can be tested without a browser. `current` is the id that owns it now (or null); returns the owner's id or null. */
export function pickClip(candidates: ClipCandidate[], current: number | null): number | null {
  let best: ClipCandidate | null = null;
  for (const candidate of candidates) {
    if (candidate.canStart && candidate.ratio >= START_RATIO && (!best || candidate.ratio > best.ratio)) best = candidate;
  }
  const owner = current === null ? null : (candidates.find((candidate) => candidate.id === current) ?? null);
  if (owner && owner.ratio >= KEEP_RATIO && (!best || best.id === owner.id || best.ratio < owner.ratio + SWITCH_MARGIN)) return owner.id;
  return best ? best.id : null;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The page-wide registry: one observer, one owner of the decoder. Touched only from effects, so the server never runs any of it.

interface Controller {
  id: number;
  ratio: number;
  canStart: () => boolean;
  /** The clip has played to its end (it holds its last frame). */
  finished: () => boolean;
  play: () => void;
  pause: () => void;
  prefetch: () => void;
  /** Back to the poster: pause, stop loading, free the decoder. */
  release: () => void;
}

const controllers = new Map<Element, Controller>();
let owner: Controller | null = null;
let visibleObserver: IntersectionObserver | null = null;
let nearObserver: IntersectionObserver | null = null;
let nextId = 1;

function arbitrate(): void {
  const all = [...controllers.values()];
  // A clip that has played to its end keeps its last frame on screen but no longer holds the decoder, so the next visible clip takes its turn (three clips side by side play
  // one after another). When it has left the screen it goes back to its poster and plays again on its next visit.
  if (owner?.finished()) owner = null;
  for (const controller of all) if (controller.finished() && controller.ratio < 0.05) controller.release();
  const winnerId = pickClip(
    all.map((controller) => ({ id: controller.id, ratio: controller.ratio, canStart: controller.canStart() })),
    owner?.id ?? null,
  );
  const winner = all.find((controller) => controller.id === winnerId) ?? null;
  if (owner && owner !== winner) {
    owner.release();
    owner = null;
  }
  if (winner) {
    owner = winner;
    if (winner.canStart()) winner.play();
  }
}

/** The visitor pressed play on this clip: it takes the decoder now, wherever it is on screen. */
function claim(controller: Controller): void {
  if (owner && owner !== controller) owner.release();
  owner = controller;
  controller.play();
}

function onVisibilityChange(): void {
  if (document.hidden) owner?.pause();
  else arbitrate();
}

/** How much of the clip is on screen, as a share of the most that could be (a 9:16 clip is often taller than a laptop's viewport). */
function visibleShare(entry: IntersectionObserverEntry): number {
  const viewport = entry.rootBounds?.height ?? window.innerHeight;
  const reachable = Math.min(1, viewport / Math.max(1, entry.boundingClientRect.height));
  return Math.min(1, entry.intersectionRatio / reachable);
}

function connectionIsLight(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return Boolean(connection?.saveData) || /(^|-)2g$/.test(connection?.effectiveType ?? '');
}

function register(element: Element, controller: Controller): void {
  visibleObserver ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const found = controllers.get(entry.target);
        if (found) found.ratio = visibleShare(entry);
      }
      arbitrate();
    },
    { threshold: Array.from({ length: 21 }, (_, step) => step / 20) },
  );
  // A clip that is about a screen away fetches its first bytes, so playing starts at once (never on a data saver or 2G).
  nearObserver ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        controllers.get(entry.target)?.prefetch();
        nearObserver?.unobserve(entry.target);
      }
    },
    { rootMargin: '100% 0px' },
  );
  if (controllers.size === 0) document.addEventListener('visibilitychange', onVisibilityChange);
  controllers.set(element, controller);
  visibleObserver.observe(element);
  nearObserver.observe(element);
}

function unregister(element: Element): void {
  const controller = controllers.get(element);
  controllers.delete(element);
  visibleObserver?.unobserve(element);
  nearObserver?.unobserve(element);
  if (controller && owner === controller) {
    owner = null;
    controller.release();
  }
  if (controllers.size === 0) document.removeEventListener('visibilitychange', onVisibilityChange);
  arbitrate();
}

// ---------------------------------------------------------------------------------------------------------------------------------------------

/** true when motion is allowed, false when the visitor asked for less (phone setting or the page's Halka mode), null until the page has mounted. */
function useMotionAllowed(): boolean | null {
  const [allowed, setAllowed] = React.useState<boolean | null>(null);
  React.useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const read = () => setAllowed(motionAllowed());
    read();
    query.addEventListener('change', read);
    // The page's own switch writes <html data-motion="static">.
    const watcher = new MutationObserver(read);
    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
    return () => {
      query.removeEventListener('change', read);
      watcher.disconnect();
    };
  }, []);
  return allowed;
}

export interface ClipProps {
  /** The resolved clip from the manifest: `getClip('a44_clip_t2')` on the server. Null or undefined (not ingested yet) draws a stand-in. */
  clip: ClipView | null | undefined;
  /** The clip's name, only used to caption the stand-in. */
  name?: string;
  /** What the clip shows. Pass "" for a purely decorative clip. */
  alt: string;
  className?: string;
  /** Inline style for the box around the video, merged over its aspect-ratio and poster background. */
  style?: React.CSSProperties;
  /** The poster is above the fold: fetch it at high priority. */
  priority?: boolean;
  /** Plays again and again. Default false: it plays once and holds its last frame. A looping clip always gets the pause button. */
  loop?: boolean;
  /** Which file the browser tries first. VP9 WebM is smaller, H.264 MP4 is the safest on a low-end phone's hardware decoder. Default `webm`. */
  prefer?: 'webm' | 'mp4';
  /** Force the pause button on or off. Default: shown when the clip is longer than 5 s or loops. */
  pauseButton?: boolean;
  /** Names of the pause button (new Hinglish strings: they need the owner's nod, like every new line). */
  pauseLabel?: string;
  playLabel?: string;
  /** Pass true inside a hidden /lab page so a stand-in names its slot even in production. */
  lab?: boolean;
  standInAspect?: string;
}

export function Clip(props: ClipProps) {
  const { clip, name, alt, className, style, lab = false, standInAspect } = props;
  if (!clip) return <StandIn id={name ?? 'clip'} kind="clip" alt={alt} className={className} style={style} lab={lab} aspect={standInAspect} />;
  return <LiveClip {...props} clip={clip} />;
}

function LiveClip({ clip, alt, className, style, priority = false, loop = false, prefer = 'webm', pauseButton, pauseLabel = 'Video roko', playLabel = 'Video chalao' }: ClipProps & { clip: ClipView }) {
  const boxRef = React.useRef<HTMLSpanElement>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const userPaused = React.useRef(false);
  const claimRef = React.useRef<(() => void) | null>(null);
  const allowed = useMotionAllowed();
  const [playing, setPlaying] = React.useState(false);
  /** True while this clip is registered to play by itself: the pause button is only worth showing then (not under reduced motion, not without IntersectionObserver). */
  const [live, setLive] = React.useState(false);

  React.useEffect(() => {
    const box = boxRef.current;
    const video = videoRef.current;
    if (!box || !video || allowed !== true || typeof IntersectionObserver === 'undefined') return;
    const controller: Controller = {
      id: nextId++,
      ratio: 0,
      canStart: () => !userPaused.current && !document.hidden && !video.ended,
      finished: () => video.ended,
      play: () => {
        // A clip that finished holds its last frame until it leaves the screen (then it is released and will play again on its next visit).
        if (video.ended) return;
        video.muted = true;
        video.preload = 'auto';
        const attempt = video.play();
        // Refused (a battery saver, a data saver): the poster stays and the pause button can still start it.
        if (attempt) attempt.catch(() => undefined);
      },
      pause: () => video.pause(),
      prefetch: () => {
        if (video.preload === 'none' && !connectionIsLight()) video.preload = 'metadata';
      },
      release: () => {
        video.pause();
        video.preload = 'none';
        video.load();
      },
    };
    claimRef.current = () => claim(controller);
    register(box, controller);
    video.addEventListener('ended', arbitrate);
    setLive(true);
    return () => {
      video.removeEventListener('ended', arbitrate);
      claimRef.current = null;
      unregister(box);
      setLive(false);
    };
  }, [allowed]);

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      userPaused.current = false;
      if (video.ended) video.currentTime = 0;
      claimRef.current?.();
    } else {
      userPaused.current = true;
      video.pause();
    }
  };

  const sources = [
    clip.webm ? <source key="webm" src={clip.webm} type='video/webm; codecs="vp9"' /> : null,
    clip.mp4 ? <source key="mp4" src={clip.mp4} type="video/mp4" /> : null,
  ];
  if (prefer === 'mp4') sources.reverse();
  const needsPause = pauseButton ?? (loop || clip.durationSec > 5);
  const accessible = alt ? ({ role: 'img', 'aria-label': alt } as const) : ({ 'aria-hidden': true } as const);

  return (
    <span
      ref={boxRef}
      className={[styles.frame, className].filter(Boolean).join(' ')}
      style={{ aspectRatio: `${clip.width} / ${clip.height}`, backgroundImage: clip.posterLqip ? `url("${clip.posterLqip}")` : undefined, ...style }}
      data-art-clip={clip.name}
    >
      {priority && clip.poster ? <link rel="preload" as="image" href={clip.poster} fetchPriority="high" /> : null}
      <video
        ref={videoRef}
        className={styles.video}
        poster={clip.poster ?? undefined}
        width={clip.width}
        height={clip.height}
        muted
        playsInline
        preload="none"
        loop={loop}
        disablePictureInPicture
        disableRemotePlayback
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onEmptied={() => setPlaying(false)}
        {...accessible}
      >
        {sources}
      </video>
      {live && needsPause ? (
        <button type="button" className={styles.pause} aria-label={playing ? pauseLabel : playLabel} onClick={toggle}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
            {playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.5v13l11-6.5z" />}
          </svg>
        </button>
      ) : null}
    </span>
  );
}
