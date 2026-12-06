'use client';

import * as React from 'react';
import type { ClipView } from './manifest';
import { StandIn } from './StandIn';
import { motionAllowed } from '../motion/wobble';
import { getSound, markSoundBlocked, subscribeSound } from './sound';
import styles from './art.module.css';

// A clip that somebody ELSE decides when to play (D-36): the page's own <Clip> plays by itself when it scrolls into view and keeps one decoder for the whole page, which is
// right for a clip in the flow of the page and wrong where a parent already knows which clip is "on": the carousel of "Ek order, teen log" (the centre card plays, the side
// cards wait), its pinned phone version (the card the scroll has reached plays) and the story's Serve picture (it plays when the stage shows it).
//   <ControlledClip clip={getClip('a46_clip_serve')} active={index === current} onEnded={next} alt="..." />
//   or, inside a parent that provides <ClipActive value={on}>, without the `active` prop;
//   or, with neither, the clip follows the nearest ancestor that carries `data-on="true|false"` (the story stage flips that attribute on the DOM itself and never re-renders its
//   cut-ins, so its Serve picture is driven this way).
// While `active` is false the clip sits on its first frame (the poster). When `active` turns true it starts from the beginning, once, WITH SOUND (D-37; sound.ts: if the browser refuses
// autoplay with sound it plays muted until the visitor's first click, tap or key press, and <SoundToggle> says so), and holds its last frame; `onEnded`
// is called at the end. Nothing plays under reduced motion or in the page's static tier (the poster stays; `onEnded` is NOT called, so a parent that advances on `onEnded` must
// also offer a way to move on that does not depend on it), in a hidden tab, or where the browser refuses autoplay (the poster stays). The files carry no audio track.

const ActiveContext = React.createContext<boolean | null>(null);

/** Tells every <ControlledClip> below it whether its picture is on show (for a parent that renders the clip from the server and cannot pass `active` down). */
export const ClipActive = ActiveContext.Provider;

export interface ControlledClipProps {
  clip: ClipView | null | undefined;
  /** Plays while true. Left out, the value of the nearest <ClipActive> is used (false when there is none). */
  active?: boolean;
  /** Called once when the clip has played to its end. */
  onEnded?: () => void;
  /** What the clip shows. Pass "" for a purely decorative clip. */
  alt: string;
  /** The clip's name, only used to caption the stand-in. */
  name?: string;
  className?: string;
  style?: React.CSSProperties;
  /** Which file the browser tries first. Default `webm` (smaller); `mp4` for the safest hardware decode. */
  prefer?: 'webm' | 'mp4';
}

export function ControlledClip({ clip, active, onEnded, alt, name, className, style, prefer = 'webm' }: ControlledClipProps) {
  const fromContext = React.useContext(ActiveContext);
  if (!clip) return <StandIn id={name ?? 'clip'} kind="clip" alt={alt} className={className} style={style} />;
  return <LiveControlledClip clip={clip} given={active ?? fromContext} onEnded={onEnded} alt={alt} className={className} style={style} prefer={prefer} />;
}

function LiveControlledClip({ clip, given, onEnded, alt, className, style, prefer }: { clip: ClipView; given: boolean | null; onEnded?: () => void; alt: string; className?: string; style?: React.CSSProperties; prefer: 'webm' | 'mp4' }) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const boxRef = React.useRef<HTMLSpanElement>(null);
  const [hostOn, setHostOn] = React.useState(false);
  // No `active` and no provider: follow the nearest ancestor's data-on attribute.
  const follow = given === null;
  const on = follow ? hostOn : given;
  const endedRef = React.useRef(onEnded);
  React.useEffect(() => {
    endedRef.current = onEnded;
  });

  React.useEffect(() => {
    if (!follow) return;
    const host = boxRef.current?.parentElement?.closest('[data-on]');
    if (!host) return;
    const read = () => setHostOn(host.getAttribute('data-on') === 'true');
    read();
    const watcher = new MutationObserver(read);
    watcher.observe(host, { attributes: true, attributeFilter: ['data-on'] });
    return () => watcher.disconnect();
  }, [follow]);

  // Play while `on`; back to the first frame when it is not.
  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (on && motionAllowed() && !document.hidden) {
      const sound = getSound();
      video.muted = !sound.wanted || sound.blocked;
      video.preload = 'auto';
      try {
        video.currentTime = 0;
      } catch {
        /* not seekable yet: it starts from the beginning anyway */
      }
      const attempt = video.play();
      if (attempt) {
        attempt.catch((error: unknown) => {
          // The browser refused to start it WITH sound (no gesture on the page yet): play it muted and remember, the first gesture unmutes everything.
          if (!video.muted && (error as { name?: string } | null)?.name === 'NotAllowedError') {
            video.muted = true;
            markSoundBlocked();
            const again = video.play();
            if (again) again.catch(() => undefined);
          }
        });
      }
    } else {
      video.pause();
      if (video.currentTime > 0) {
        try {
          video.currentTime = 0;
        } catch {
          /* ignore */
        }
      }
    }
  }, [on]);

  // The visitor's sound choice (the toggle, or the first gesture after a refused autoplay) reaches the playing clip at once, inside his gesture.
  React.useEffect(
    () =>
      subscribeSound(() => {
        const video = videoRef.current;
        if (!video) return;
        const sound = getSound();
        video.muted = !sound.wanted || sound.blocked;
      }),
    [],
  );

  // The parent is told when the clip ends.
  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const ended = () => endedRef.current?.();
    video.addEventListener('ended', ended);
    return () => video.removeEventListener('ended', ended);
  }, []);

  // The page's static tier or a hidden tab stops it at once.
  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const stop = () => {
      if (!motionAllowed() || document.hidden) video.pause();
    };
    const watcher = new MutationObserver(stop);
    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
    document.addEventListener('visibilitychange', stop);
    return () => {
      watcher.disconnect();
      document.removeEventListener('visibilitychange', stop);
    };
  }, []);

  const sources = [
    clip.webm ? <source key="webm" src={clip.webm} type='video/webm; codecs="vp9"' /> : null,
    clip.mp4 ? <source key="mp4" src={clip.mp4} type="video/mp4" /> : null,
  ];
  if (prefer === 'mp4') sources.reverse();
  const accessible = alt ? ({ role: 'img', 'aria-label': alt } as const) : ({ 'aria-hidden': true } as const);

  return (
    <span
      ref={boxRef}
      className={[styles.frame, className].filter(Boolean).join(' ')}
      style={{ aspectRatio: `${clip.width} / ${clip.height}`, backgroundImage: clip.posterLqip ? `url("${clip.posterLqip}")` : undefined, ...style }}
      data-art-clip={clip.name}
      data-on={on ? 'true' : 'false'}
    >
      <video
        ref={videoRef}
        className={styles.video}
        poster={clip.poster ?? undefined}
        width={clip.width}
        height={clip.height}
        muted
        playsInline
        preload="metadata"
        disablePictureInPicture
        disableRemotePlayback
        {...accessible}
      >
        {sources}
      </video>
    </span>
  );
}
