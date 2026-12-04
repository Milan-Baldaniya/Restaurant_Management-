'use client';

import * as React from 'react';
import Image from 'next/image';
import { EntIconButton } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import type { MenuItem } from '@/lib/services/types';
import styles from '../landing.module.css';

/**
 * The popular dishes as a row that snaps to its middle card (the `full` tier turns the cards as they pass the middle, in CSS, by scroll
 * position; the others show them flat). A carousel that can be dragged also has buttons, and each card is a button too, so it works
 * with a thumb, a keyboard, a switch or a screen reader. Nothing advances by itself.
 */
export function Coverflow({
  items,
  activeId,
  onActive,
  label,
  prevLabel,
  nextLabel,
}: {
  items: MenuItem[];
  activeId: string;
  onActive: (id: string) => void;
  label: string;
  prevLabel: string;
  nextLabel: string;
}) {
  const { locale, number } = useLocale();
  const trackRef = React.useRef<HTMLDivElement>(null);
  const index = Math.max(0, items.findIndex((item) => item.id === activeId));
  // Only the first three photos are fetched with the page; the rest follow when the browser is idle, so they do not compete with the
  // headline, the fonts and the scripts on a slow connection (the page waited on 350 KB of photos nobody could see yet).
  const [allPhotos, setAllPhotos] = React.useState(false);
  React.useEffect(() => {
    const show = () => setAllPhotos(true);
    const handle = typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(show, { timeout: 4000 }) : window.setTimeout(show, 2500);
    return () => (typeof window.cancelIdleCallback === 'function' ? window.cancelIdleCallback(handle) : window.clearTimeout(handle));
  }, []);

  const center = React.useCallback((i: number) => {
    const slide = trackRef.current?.children[i] as HTMLElement | undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    slide?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }, []);

  // Which card is in the middle once a swipe has come to rest: `scrollend` where it exists, a short pause after the last scroll elsewhere.
  React.useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const settle = () => {
      const middle = track.scrollLeft + track.clientWidth / 2;
      let best = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      Array.from(track.children).forEach((child, i) => {
        const slide = child as HTMLElement;
        const distance = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - middle);
        if (distance < bestDistance) {
          best = i;
          bestDistance = distance;
        }
      });
      onActive(items[best].id);
    };
    let timer: number | undefined;
    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, 140);
    };
    const hasScrollEnd = 'onscrollend' in window;
    track.addEventListener(hasScrollEnd ? 'scrollend' : 'scroll', hasScrollEnd ? settle : onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      track.removeEventListener(hasScrollEnd ? 'scrollend' : 'scroll', hasScrollEnd ? settle : onScroll);
    };
  }, [items, onActive]);

  const go = (step: number) => {
    const next = Math.min(items.length - 1, Math.max(0, index + step));
    onActive(items[next].id);
    center(next);
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} data-testid="coverflow">
      <div ref={trackRef} className={styles.flowTrack}>
        {items.map((item, i) => {
          const name = resolveLocalizedText(item.name, locale);
          const active = item.id === activeId;
          return (
            <div key={item.id} role="group" aria-roledescription="slide" aria-label={`${number(i + 1)} / ${number(items.length)}`} className={styles.flowSlide}>
              <button
                type="button"
                className={styles.flowCard}
                aria-label={name}
                aria-current={active ? 'true' : undefined}
                data-testid={`flow-${item.id}`}
                onClick={() => {
                  onActive(item.id);
                  center(i);
                }}
              >
                {item.imageUrl && (i < 3 || allPhotos) ? <Image src={item.imageUrl} alt="" fill unoptimized sizes="152px" className="object-cover" priority={i === 0} /> : null}
              </button>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-center gap-2">
        <EntIconButton icon="arrow_back" label={prevLabel} onClick={() => go(-1)} disabled={index === 0} data-testid="flow-prev" sx={{ width: (theme: any) => theme.spacing(12), height: (theme: any) => theme.spacing(12) }} />
        <span className="min-w-12 text-center font-mono text-m3-label-large tabular-nums text-on-surface-variant" aria-hidden="true">
          {number(index + 1)} / {number(items.length)}
        </span>
        <EntIconButton icon="arrow_forward" label={nextLabel} onClick={() => go(1)} disabled={index === items.length - 1} data-testid="flow-next" sx={{ width: (theme: any) => theme.spacing(12), height: (theme: any) => theme.spacing(12) }} />
      </div>
    </div>
  );
}
